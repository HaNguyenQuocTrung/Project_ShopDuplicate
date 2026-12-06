import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma, PaymentMethod, PaymentStatus, OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getEffectiveStoreSettings } from "@/server/store-settings";
import { checkoutSchema } from "@/lib/commerce/validation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vui lòng kiểm tra lại thông tin đặt hàng.", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const storeSettings = await getEffectiveStoreSettings();
  const session = await getServerSession(authOptions);
  if (input.paymentMethod === "COD" && !storeSettings.payment.codEnabled) return NextResponse.json({ error: "Cash on delivery is disabled." }, { status: 422 });
  if (input.paymentMethod === "BANK_TRANSFER" && (!storeSettings.payment.vietQrEnabled || !storeSettings.payment.bankId || !storeSettings.payment.accountNumber)) return NextResponse.json({ error: "Cửa hàng chưa cấu hình thanh toán chuyển khoản." }, { status: 422 });
  try {
    const result = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { items: true } });
      if (duplicate) return { order: duplicate, reused: true };
      const ids = [...new Set(input.items.map((item) => item.variantId))];
      if (ids.length !== input.items.length) throw new Error("DUPLICATE_CART_ITEM");
      const variants = await tx.productVariant.findMany({ where: { id: { in: ids }, isActive: true }, include: { product: true } });
      if (variants.length !== ids.length || variants.some((variant) => variant.product.status !== "ACTIVE")) throw new Error("PRODUCT_UNAVAILABLE");
      const byId = new Map(variants.map((variant) => [variant.id, variant]));
      let subtotal = 0;
      for (const item of input.items) {
        const variant = byId.get(item.variantId)!;
        if (variant.stock < item.quantity) throw new Error("INSUFFICIENT_STOCK");
        subtotal += variant.price * item.quantity;
      }
      const shippingFee = subtotal >= Number(storeSettings.shipping.freeShippingThreshold) ? 0 : Number(storeSettings.shipping.defaultFee);
      const orderCode = `OD${new Date().toISOString().slice(2,10).replaceAll("-","")}${randomBytes(3).toString("hex").toUpperCase()}`;
      const order = await tx.order.create({ data: { orderCode, userId: session?.user?.id || null, status: OrderStatus.PENDING, paymentMethod: input.paymentMethod as PaymentMethod, paymentStatus: PaymentStatus.PENDING, subtotal, shippingFee, total: subtotal + shippingFee, recipientName: input.recipientName, recipientPhone: input.recipientPhone, province: input.province, district: input.district, ward: input.ward, street: input.street, customerNote: input.customerNote, idempotencyKey: input.idempotencyKey,
        items: { create: input.items.map((item) => { const variant = byId.get(item.variantId)!; return { variantId: variant.id, productName: variant.product.name, variantName: variant.label, sku: variant.sku ?? "", unitPrice: variant.price, quantity: item.quantity, lineTotal: variant.price * item.quantity }; }) },
        payment: { create: { method: input.paymentMethod as PaymentMethod, status: PaymentStatus.PENDING, amount: subtotal + shippingFee } },
      }, include: { items: true } });
      for (const item of input.items) {
        const variant = byId.get(item.variantId)!;
        if (variant.stock > 0) {
          const changed = await tx.productVariant.updateMany({ where: { id: variant.id, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
          if (changed.count !== 1) throw new Error("INSUFFICIENT_STOCK");
          await tx.inventoryMovement.create({ data: { variantId: variant.id, orderId: order.id, delta: -item.quantity, reason: "ORDER_PLACED", reference: order.orderCode } });
          const product = await tx.product.update({ where: { id: variant.productId }, data: { stock: { decrement: item.quantity } }, select: { stock: true } });
          if (product.stock === 0) await tx.product.update({ where: { id: variant.productId }, data: { status: "OUT_OF_STOCK" } });
        }
      }
      return { order, reused: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    const order = result.order;
    const bank = storeSettings.payment;
    const qrUrl = input.paymentMethod === "BANK_TRANSFER" ? `https://img.vietqr.io/image/${encodeURIComponent(String(bank.bankId))}-${encodeURIComponent(String(bank.accountNumber))}-compact2.png?amount=${order.total}&addInfo=${encodeURIComponent(order.orderCode)}&accountName=${encodeURIComponent(String(bank.accountName))}` : null;
    return NextResponse.json({ orderCode: order.orderCode, status: order.status, total: order.total, subtotal: order.subtotal, shippingFee: order.shippingFee, paymentMethod: order.paymentMethod, qrUrl, bank: qrUrl ? { bankId: bank.bankId, accountNumber: bank.accountNumber, accountName: bank.accountName, transferContent: order.orderCode } : null, reused: result.reused }, { status: result.reused ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN";
    const known: Record<string,string> = { DUPLICATE_CART_ITEM: "Giỏ hàng có sản phẩm bị trùng.", PRODUCT_UNAVAILABLE: "Một hoặc nhiều sản phẩm không còn khả dụng.", INSUFFICIENT_STOCK: "Tồn kho vừa thay đổi. Vui lòng cập nhật lại số lượng." };
    if (message in known) return NextResponse.json({ error: known[message] }, { status: 409 });
    console.error("Checkout failed", error);
    return NextResponse.json({ error: "Không thể tạo đơn hàng. Vui lòng thử lại." }, { status: 500 });
  }
}

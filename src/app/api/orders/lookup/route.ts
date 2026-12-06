import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
const schema = z.object({ orderCode: z.string().trim().min(5).max(32), phone: z.string().trim().min(9).max(15) });
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vui lòng nhập mã đơn và số điện thoại hợp lệ." }, { status: 400 });
  const order = await prisma.order.findFirst({ where: { orderCode: parsed.data.orderCode.toUpperCase(), recipientPhone: parsed.data.phone }, select: { orderCode: true, status: true, paymentMethod: true, paymentStatus: true, subtotal: true, discount: true, shippingFee: true, total: true, recipientName: true, recipientPhone: true, province: true, district: true, ward: true, street: true, createdAt: true, items: { select: { productName: true, variantName: true, sku: true, unitPrice: true, quantity: true, lineTotal: true } } } });
  if (!order) return NextResponse.json({ error: "Không tìm thấy đơn hàng với thông tin đã cung cấp." }, { status: 404 });
  return NextResponse.json(order);
}

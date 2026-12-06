import { NextRequest, NextResponse } from "next/server";
import { Prisma, OrderStatus, PaymentStatus, ProductStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { shopConfig } from "@/config/shop.config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonObject = z.record(z.string(), z.unknown());
const variantSchema = z.object({ id: z.string().optional(), sku: z.string().trim().optional().nullable(), label: z.string().trim().min(1).default("Default"), price: z.number().int().nonnegative(), compareAtPrice: z.number().int().nonnegative().nullable().optional(), stock: z.number().int().nonnegative(), isActive: z.boolean().default(true) });
const productSchema = z.object({ id: z.string().optional(), categoryId: z.string().nullable().optional(), name: z.string().trim().min(1), slug: z.string().trim().min(1), code: z.string().trim().nullable().optional(), description: z.string().default(""), price: z.number().int().nonnegative().default(0), stock: z.number().int().nonnegative().default(0), shortDescription: z.string().nullable().optional(), status: z.nativeEnum(ProductStatus).default("DRAFT"), isFeatured: z.boolean().default(false), images: z.array(z.object({ url: z.string().min(1).refine((value) => value.startsWith("/") || /^https?:\/\//.test(value), "Image URL must be an absolute HTTP(S) URL or a site-relative path."), alt: z.string().nullable().optional() })).default([]), variants: z.array(variantSchema).default([]) });
const categorySchema = z.object({ id: z.string().optional(), name: z.string().trim().min(1), slug: z.string().trim().min(1), description: z.string().nullable().optional(), imageUrl: z.string().nullable().optional(), isActive: z.boolean().default(true), sortOrder: z.number().int().default(0),  });
const settingsKeys = ["hero", "branding", "contact", "shipping", "payment"] as const;

export async function GET(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params;
  try {
    if (resource === "overview") {
      const [revenue, pendingOrders, newOrders, topItems, lowStock, orderCounts] = await Promise.all([
        prisma.order.aggregate({ where: { paymentStatus: "PAID", status: { not: "CANCELLED" } }, _sum: { total: true } }),
        prisma.order.count({ where: { status: "PENDING" } }),
        prisma.order.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
        prisma.orderItem.groupBy({ by: ["productName"], _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: 8 }),
        prisma.productVariant.findMany({ where: { isActive: true, stock: { lte: 5 } }, include: { product: { select: { name: true, slug: true } } }, orderBy: { stock: "asc" }, take: 20 }),
        prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      ]);
      return NextResponse.json({ revenue: revenue._sum.total ?? 0, pendingOrders, newOrders, topItems, lowStock, orderCounts });
    }
    if (resource === "categories") return NextResponse.json(await prisma.category.findMany({ include: { _count: { select: { products: true } } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }));
    if (resource === "products") return NextResponse.json(await prisma.product.findMany({ include: { category: true, variants: true, images: true }, orderBy: { updatedAt: "desc" } }));
    if (resource === "orders") { const status = request.nextUrl.searchParams.get("status"); const valid = ["PENDING", "PAID", "SHIPPING", "COMPLETED", "CANCELLED"]; return NextResponse.json(await prisma.order.findMany({ where: status && valid.includes(status) ? { status: status as OrderStatus } : {}, include: { items: true, payment: true }, orderBy: { createdAt: "desc" }, take: 200 })); }
    if (resource === "settings") {
      const rows = await prisma.storeSetting.findMany({ where: { key: { in: [...settingsKeys] } } });
      const fallback = { hero: shopConfig.hero, branding: { logoUrl: shopConfig.logoUrl }, contact: shopConfig.contact, shipping: shopConfig.shipping, payment: shopConfig.payment };
      const values = Object.fromEntries(settingsKeys.map(key => [key, rows.find(row => row.key === key)?.value ?? fallback[key]]));
      return NextResponse.json({ settings: values, fallback, sensitive: ["BANK_ID", "BANK_ACCOUNT_NUMBER", "BANK_ACCOUNT_NAME"] });
    }
    return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  } catch (error) { console.error("Admin GET failed", error); return NextResponse.json({ error: "Unable to load admin data." }, { status: 500 }); }
}

export async function POST(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params; const body: unknown = await request.json().catch(() => null);
  try {
    if (resource === "categories") { const p = categorySchema.safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); const { id, ...data } = p.data; const result = id ? await prisma.category.update({ where: { id }, data }) : await prisma.category.create({ data }); return NextResponse.json(result, { status: id ? 200 : 201 }); }
    if (resource === "products") {
      const p = productSchema.safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); const { id, variants: submittedVariants, images, ...data } = p.data;
      const variants = submittedVariants.length ? submittedVariants : [{ label: "Default", sku: null, price: data.price, stock: data.stock, isActive: true }];
      const activeVariants = variants.filter((variant) => variant.isActive);
      const productPrice = activeVariants.length ? Math.min(...activeVariants.map((variant) => variant.price)) : data.price;
      const productStock = activeVariants.reduce((total, variant) => total + variant.stock, 0);
      const productStatus: ProductStatus = data.status === "DRAFT" ? ProductStatus.DRAFT : data.status === "OUT_OF_STOCK" || productStock === 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE;
      const productData = { ...data, status: productStatus, price: productPrice, stock: productStock };
      const productCreateData: Prisma.ProductUncheckedCreateInput = { ...productData, publishedAt: productStatus !== ProductStatus.DRAFT ? new Date() : null };
      const productUpdateData: Prisma.ProductUncheckedUpdateInput = { ...productData, publishedAt: productStatus !== ProductStatus.DRAFT ? new Date() : null };
      const saved = await prisma.$transaction(async tx => {
        const product = id ? await tx.product.update({ where: { id }, data: productUpdateData }) : await tx.product.create({ data: productCreateData });
        const retained = variants.flatMap(v => v.id ? [v.id] : []);
        if (id) {
          const historical = await tx.productVariant.findMany({ where: { productId: product.id, id: { notIn: retained }, orderItems: { some: {} } }, select: { id: true } });
          if (historical.length) await tx.productVariant.updateMany({ where: { id: { in: historical.map((variant) => variant.id) } }, data: { isActive: false } });
          await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: retained }, orderItems: { none: {} } } });
        }
        for (const v of variants) { const { id: variantId, ...vData } = v; const payload = vData; if (variantId) await tx.productVariant.update({ where: { id: variantId, productId: product.id }, data: payload }); else await tx.productVariant.create({ data: { ...payload, productId: product.id } }); }
        await tx.productImage.deleteMany({ where: { productId: product.id } });
        if (images.length) await tx.productImage.createMany({ data: images.map((image, index) => ({ productId: product.id, url: image.url, alt: image.alt ?? null, sortOrder: index, isPrimary: index === 0 })) });
        return tx.product.findUnique({ where: { id: product.id }, include: { variants: true, category: true, images: true } });
      }); return NextResponse.json(saved, { status: id ? 200 : 201 });
    }
    if (resource === "settings") {
      const p = z.object({ key: z.enum(settingsKeys), value: jsonObject }).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
      if (p.data.key === "shipping") { const s = z.object({ freeShippingThreshold: z.number().nonnegative(), defaultFee: z.number().nonnegative(), policyUrl: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "payment") { const s = z.object({ codEnabled: z.boolean(), vietQrEnabled: z.boolean() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "hero") { const s = z.object({ eyebrow: z.string(), title: z.string(), subtitle: z.string(), imageUrl: z.string(), ctaLabel: z.string(), ctaHref: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "branding") { const s = z.object({ logoUrl: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "contact") { const s = z.object({ email: z.string(), phone: z.string(), address: z.string(), socialLinks: z.object({ facebook: z.string(), instagram: z.string() }) }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      const row = await prisma.storeSetting.upsert({ where: { key: p.data.key }, create: { key: p.data.key, value: p.data.value as Prisma.InputJsonValue }, update: { value: p.data.value as Prisma.InputJsonValue } }); return NextResponse.json(row);
    }
    return NextResponse.json({ error: "Unsupported create operation." }, { status: 405 });
  } catch (error) { console.error("Admin POST failed", error); return NextResponse.json({ error: "Unable to save admin data. Check unique fields and references." }, { status: 409 }); }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params; const body: unknown = await request.json().catch(() => null);
  try {
    if (resource === "orders") {
      const p = z.object({ id: z.string(), status: z.nativeEnum(OrderStatus).optional(), paymentStatus: z.nativeEnum(PaymentStatus).optional() }).refine(v => v.status || v.paymentStatus).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
      const result = await prisma.$transaction(async tx => {
        const order = await tx.order.findUnique({ where: { id: p.data.id }, include: { items: true, payment: true } }); if (!order) throw new Error("NOT_FOUND");
        const nextStatus = p.data.status ?? order.status;
        const allowed: Record<string, string[]> = { PENDING: ["PAID", "CANCELLED"], PAID: ["SHIPPING", "CANCELLED"], SHIPPING: ["COMPLETED", "CANCELLED"], COMPLETED: [], CANCELLED: [] };
        if (p.data.status && nextStatus !== order.status && !allowed[order.status].includes(nextStatus)) throw new Error("INVALID_TRANSITION");
        if (nextStatus === "CANCELLED" && order.status !== "CANCELLED") {
          for (const item of order.items) {
            // Restore only inventory reserved by this order.
            const reservation = await tx.inventoryMovement.findFirst({ where: { orderId: order.id, variantId: item.variantId, reason: "ORDER_PLACED" } });
            if (!reservation) continue;
            const prior = await tx.inventoryMovement.findFirst({ where: { orderId: order.id, variantId: item.variantId, reason: "ORDER_RESTORED" } });
            if (prior) continue;
            const variant = await tx.productVariant.findUnique({ where: { id: item.variantId }, select: { productId: true } });
            if (!variant) continue;
            await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
            const product = await tx.product.update({ where: { id: variant.productId }, data: { stock: { increment: item.quantity } }, select: { stock: true, status: true } });
            if (product.status === "OUT_OF_STOCK" && product.stock > 0) await tx.product.update({ where: { id: variant.productId }, data: { status: "ACTIVE", publishedAt: new Date() } });
            await tx.inventoryMovement.create({ data: { variantId: item.variantId, orderId: order.id, delta: item.quantity, reason: "ORDER_RESTORED", reference: order.orderCode } });
          }
        }
        const paymentStatus = p.data.paymentStatus ?? (nextStatus === "PAID" ? PaymentStatus.PAID : nextStatus === "CANCELLED" ? PaymentStatus.FAILED : order.paymentStatus);
        const updated = await tx.order.update({ where: { id: order.id }, data: { ...(p.data.status ? { status: nextStatus, ...(nextStatus === "COMPLETED" ? { completedAt: new Date() } : {}), ...(nextStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}) } : {}), paymentStatus, ...(nextStatus === "PAID" ? { paidAt: new Date() } : {}) }, include: { items: true, payment: true } });
        if (order.payment) await tx.payment.update({ where: { orderId: order.id }, data: { status: paymentStatus, ...(paymentStatus === "PAID" ? { paidAt: new Date() } : {}) } });
        return updated;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }); return NextResponse.json(result);
    }
    if (resource === "categories") { const p = z.object({ id: z.string(), isActive: z.boolean() }).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); return NextResponse.json(await prisma.category.update({ where: { id: p.data.id }, data: { isActive: p.data.isActive } })); }
    if (resource === "products") {
      const p = z.object({ id: z.string(), status: z.nativeEnum(ProductStatus).optional(), variantId: z.string().optional(), isActive: z.boolean().optional() }).refine(v => v.status || (v.variantId && v.isActive !== undefined)).safeParse(body);
      if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
      if (p.data.variantId) {
        const updated = await prisma.$transaction(async (tx) => {
          const variant = await tx.productVariant.update({ where: { id: p.data.variantId, productId: p.data.id }, data: { isActive: p.data.isActive } });
          const aggregate = await tx.productVariant.aggregate({ where: { productId: p.data.id, isActive: true }, _sum: { stock: true } });
          const stock = aggregate._sum.stock ?? 0;
          const product = await tx.product.findUniqueOrThrow({ where: { id: p.data.id }, select: { status: true } });
          await tx.product.update({ where: { id: p.data.id }, data: { stock, status: product.status === "DRAFT" ? "DRAFT" : stock === 0 ? "OUT_OF_STOCK" : product.status === "OUT_OF_STOCK" ? "ACTIVE" : "ACTIVE" } });
          return variant;
        });
        return NextResponse.json(updated);
      }
      const product = await prisma.product.findUniqueOrThrow({ where: { id: p.data.id }, select: { stock: true } });
      const status = p.data.status === "ACTIVE" && product.stock === 0 ? "OUT_OF_STOCK" : p.data.status;
      return NextResponse.json(await prisma.product.update({ where: { id: p.data.id }, data: { status, publishedAt: status === "DRAFT" ? null : new Date() } }));
    }
    return NextResponse.json({ error: "Unsupported update operation." }, { status: 405 });
  } catch (error) { const message = error instanceof Error ? error.message : ""; const status = message === "NOT_FOUND" ? 404 : message === "INVALID_TRANSITION" ? 409 : 400; return NextResponse.json({ error: message === "INVALID_TRANSITION" ? "Invalid order status transition." : "Unable to update record." }, { status }); }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params; const id = request.nextUrl.searchParams.get("id"); if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });
  try {
    if (resource === "categories") await prisma.category.delete({ where: { id } });
    else if (resource === "products") { const referenced = await prisma.orderItem.count({ where: { variant: { productId: id } } }); if (referenced) await prisma.product.update({ where: { id }, data: { status: "DRAFT" } }); else await prisma.product.delete({ where: { id } }); }
        else return NextResponse.json({ error: "Unsupported delete operation." }, { status: 405 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Record cannot be deleted because it is referenced or no longer exists." }, { status: 409 }); }
}

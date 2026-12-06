import { NextRequest, NextResponse } from "next/server";
import { Prisma, DiscountType, OrderStatus, PaymentStatus, ProductStatus, VariantAvailability } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { shopConfig } from "@/config/shop.config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const jsonObject = z.record(z.string(), z.unknown());
const variantSchema = z.object({ id: z.string().optional(), sku: z.string().trim().min(1), name: z.string().trim().min(1), attributes: z.array(z.object({ name: z.string(), value: z.string() })).default([]), price: z.number().int().nonnegative(), compareAtPrice: z.number().int().nonnegative().nullable().optional(), stock: z.number().int().nonnegative(), availability: z.nativeEnum(VariantAvailability).optional(), isActive: z.boolean().default(true) });
const productSchema = z.object({ id: z.string().optional(), categoryId: z.string(), name: z.string().trim().min(1), slug: z.string().trim().min(1), code: z.string().trim().min(1), description: z.string(), shortDescription: z.string().nullable().optional(), status: z.nativeEnum(ProductStatus).default("DRAFT"), isFeatured: z.boolean().default(false), attributes: z.array(z.object({ name: z.string(), value: z.string() })).default([]), variants: z.array(variantSchema).min(1) });
const categorySchema = z.object({ id: z.string().optional(), name: z.string().trim().min(1), slug: z.string().trim().min(1), description: z.string().nullable().optional(), imageUrl: z.string().nullable().optional(), isActive: z.boolean().default(true), sortOrder: z.number().int().default(0), parentId: z.string().nullable().optional() });
const couponSchema = z.object({ id: z.string().optional(), code: z.string().trim().min(2).transform(v => v.toUpperCase()), description: z.string().nullable().optional(), discountType: z.nativeEnum(DiscountType), discountValue: z.number().int().positive(), minOrderValue: z.number().int().nonnegative().default(0), maxDiscount: z.number().int().positive().nullable().optional(), usageLimit: z.number().int().positive().nullable().optional(), startsAt: z.string().datetime().nullable().optional(), expiresAt: z.string().datetime().nullable().optional(), isActive: z.boolean().default(true) }).superRefine((value, ctx) => { if (value.discountType === DiscountType.PERCENTAGE && value.discountValue > 100) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Percentage discounts cannot exceed 100." }); if (value.startsAt && value.expiresAt && new Date(value.expiresAt) < new Date(value.startsAt)) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Expiry must be after the start date." }); });
const settingsKeys = ["hero", "contact", "shipping", "bankTransfer"] as const;

export async function GET(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params;
  try {
    if (resource === "overview") {
      const [revenue, pendingOrders, newOrders, topItems, lowStock, orderCounts] = await Promise.all([
        prisma.order.aggregate({ where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } }, _sum: { total: true } }),
        prisma.order.count({ where: { status: "PENDING" } }),
        prisma.order.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
        prisma.orderItem.groupBy({ by: ["productName"], _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: 8 }),
        prisma.productVariant.findMany({ where: { isActive: true, availability: "IN_STOCK", stock: { lte: 5 } }, include: { product: { select: { name: true, slug: true } } }, orderBy: { stock: "asc" }, take: 20 }),
        prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      ]);
      return NextResponse.json({ revenue: revenue._sum.total ?? 0, pendingOrders, newOrders, topItems, lowStock, orderCounts });
    }
    if (resource === "categories") return NextResponse.json(await prisma.category.findMany({ include: { _count: { select: { products: true } } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }));
    if (resource === "products") return NextResponse.json(await prisma.product.findMany({ include: { category: true, variants: true, images: true }, orderBy: { updatedAt: "desc" } }));
    if (resource === "orders") { const status = request.nextUrl.searchParams.get("status"); const valid = ["PENDING", "PAID", "PROCESSING", "SHIPPING", "COMPLETED", "CANCELLED", "REFUNDED"]; return NextResponse.json(await prisma.order.findMany({ where: status && valid.includes(status) ? { status: status as OrderStatus } : {}, include: { items: true, payment: true, coupon: true }, orderBy: { createdAt: "desc" }, take: 200 })); }
    if (resource === "coupons") return NextResponse.json(await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }));
    if (resource === "settings") {
      const rows = await prisma.storeSetting.findMany({ where: { key: { in: [...settingsKeys] } } });
      const fallback = { hero: shopConfig.hero, contact: shopConfig.contact, shipping: shopConfig.shipping, bankTransfer: shopConfig.bankTransfer };
      const values = Object.fromEntries(settingsKeys.map(key => [key, rows.find(row => row.key === key)?.value ?? fallback[key]]));
      return NextResponse.json({ settings: values, fallback, sensitive: ["bankTransfer.bankId", "bankTransfer.accountNumber", "bankTransfer.accountName"] });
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
      const p = productSchema.safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); const { id, variants, ...data } = p.data;
      const saved = await prisma.$transaction(async tx => {
        const product = id ? await tx.product.update({ where: { id }, data: { ...data, attributes: data.attributes as Prisma.InputJsonValue, publishedAt: data.status === "ACTIVE" ? new Date() : undefined } }) : await tx.product.create({ data: { ...data, attributes: data.attributes as Prisma.InputJsonValue, publishedAt: data.status === "ACTIVE" ? new Date() : null } });
        const retained = variants.flatMap(v => v.id ? [v.id] : []);
        if (id) await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: retained }, orderItems: { none: {} } } });
        for (const v of variants) { const { id: variantId, ...vData } = v; const payload = { ...vData, attributes: vData.attributes as Prisma.InputJsonValue, availability: vData.availability ?? (vData.stock > 0 ? VariantAvailability.IN_STOCK : VariantAvailability.OUT_OF_STOCK) }; if (variantId) await tx.productVariant.update({ where: { id: variantId, productId: product.id }, data: payload }); else await tx.productVariant.create({ data: { ...payload, productId: product.id } }); }
        return tx.product.findUnique({ where: { id: product.id }, include: { variants: true, category: true } });
      }); return NextResponse.json(saved, { status: id ? 200 : 201 });
    }
    if (resource === "coupons") { const p = couponSchema.safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); const { id, startsAt, expiresAt, ...data } = p.data; const values = { ...data, startsAt: startsAt ? new Date(startsAt) : null, expiresAt: expiresAt ? new Date(expiresAt) : null }; const result = id ? await prisma.coupon.update({ where: { id }, data: values }) : await prisma.coupon.create({ data: values }); return NextResponse.json(result, { status: id ? 200 : 201 }); }
    if (resource === "settings") {
      const p = z.object({ key: z.enum(settingsKeys), value: jsonObject }).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
      if (p.data.key === "shipping") { const s = z.object({ freeShippingThreshold: z.number().nonnegative(), defaultFee: z.number().nonnegative(), policyUrl: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "bankTransfer") { const s = z.object({ enabled: z.boolean(), bankId: z.string(), accountNumber: z.string(), accountName: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "hero") { const s = z.object({ eyebrow: z.string(), title: z.string(), description: z.string(), imageUrl: z.string(), ctaLabel: z.string(), ctaHref: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
      if (p.data.key === "contact") { const s = z.object({ email: z.string(), phone: z.string(), address: z.string(), facebookUrl: z.string(), instagramUrl: z.string() }).safeParse(p.data.value); if (!s.success) return NextResponse.json({ error: s.error.flatten() }, { status: 400 }); }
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
        const nextStatus = p.data.status ?? (p.data.paymentStatus === PaymentStatus.REFUNDED ? OrderStatus.REFUNDED : order.status);
        const allowed: Record<string, string[]> = { PENDING: ["PAID", "CANCELLED"], PAID: ["PROCESSING", "SHIPPING", "CANCELLED", "REFUNDED"], PROCESSING: ["SHIPPING", "CANCELLED"], SHIPPING: ["COMPLETED", "CANCELLED", "REFUNDED"], COMPLETED: ["CANCELLED", "REFUNDED"], CANCELLED: [], REFUNDED: [] };
        if (p.data.status && nextStatus !== order.status && !allowed[order.status].includes(nextStatus)) throw new Error("INVALID_TRANSITION");
        if ((nextStatus === "CANCELLED" || nextStatus === "REFUNDED") && order.status !== "CANCELLED" && order.status !== "REFUNDED") {
          for (const item of order.items) {
            // Restore only variants that this checkout actually decremented. This remains
            // correct even if the variant's availability was edited after the order.
            const reservation = await tx.inventoryMovement.findFirst({ where: { orderId: order.id, variantId: item.variantId, reason: "ORDER_PLACED" } });
            if (!reservation) continue;
            const prior = await tx.inventoryMovement.findFirst({ where: { orderId: order.id, variantId: item.variantId, reason: "ORDER_RESTORED" } });
            if (prior) continue;
            await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity }, availability: "IN_STOCK" } });
            await tx.inventoryMovement.create({ data: { variantId: item.variantId, orderId: order.id, delta: item.quantity, reason: "ORDER_RESTORED", reference: order.orderCode } });
          }
          if (order.couponId) await tx.coupon.updateMany({ where: { id: order.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
        }
        const paymentStatus = p.data.paymentStatus ?? (nextStatus === "PAID" ? PaymentStatus.PAID : nextStatus === "REFUNDED" || (nextStatus === "CANCELLED" && order.paymentStatus === PaymentStatus.PAID) ? PaymentStatus.REFUNDED : nextStatus === "CANCELLED" ? PaymentStatus.FAILED : order.paymentStatus);
        const updated = await tx.order.update({ where: { id: order.id }, data: { ...(p.data.status ? { status: nextStatus, ...(nextStatus === "COMPLETED" ? { completedAt: new Date() } : {}), ...(nextStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}) } : {}), paymentStatus, ...(nextStatus === "PAID" ? { paidAt: new Date() } : {}) }, include: { items: true, payment: true } });
        if (order.payment) await tx.payment.update({ where: { orderId: order.id }, data: { status: paymentStatus, ...(paymentStatus === "PAID" ? { paidAt: new Date() } : {}) } });
        return updated;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }); return NextResponse.json(result);
    }
    if (resource === "coupons") { const p = z.object({ id: z.string(), isActive: z.boolean() }).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); return NextResponse.json(await prisma.coupon.update({ where: { id: p.data.id }, data: { isActive: p.data.isActive } })); }
    if (resource === "categories") { const p = z.object({ id: z.string(), isActive: z.boolean() }).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); return NextResponse.json(await prisma.category.update({ where: { id: p.data.id }, data: { isActive: p.data.isActive } })); }
    if (resource === "products") { const p = z.object({ id: z.string(), status: z.nativeEnum(ProductStatus).optional(), variantId: z.string().optional(), isActive: z.boolean().optional() }).refine(v => v.status || (v.variantId && v.isActive !== undefined)).safeParse(body); if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 }); if (p.data.variantId) return NextResponse.json(await prisma.productVariant.update({ where: { id: p.data.variantId, productId: p.data.id }, data: { isActive: p.data.isActive } })); return NextResponse.json(await prisma.product.update({ where: { id: p.data.id }, data: { status: p.data.status, publishedAt: p.data.status === "ACTIVE" ? new Date() : null } })); }
    return NextResponse.json({ error: "Unsupported update operation." }, { status: 405 });
  } catch (error) { const message = error instanceof Error ? error.message : ""; const status = message === "NOT_FOUND" ? 404 : message === "INVALID_TRANSITION" ? 409 : 400; return NextResponse.json({ error: message === "INVALID_TRANSITION" ? "Invalid order status transition." : "Unable to update record." }, { status }); }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const auth = await requireAdmin(); if (auth.response) return auth.response;
  const { resource } = await context.params; const id = request.nextUrl.searchParams.get("id"); if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });
  try {
    if (resource === "categories") await prisma.category.delete({ where: { id } });
    else if (resource === "products") { const referenced = await prisma.orderItem.count({ where: { variant: { productId: id } } }); if (referenced) await prisma.product.update({ where: { id }, data: { status: "ARCHIVED" } }); else await prisma.product.delete({ where: { id } }); }
    else if (resource === "coupons") await prisma.coupon.delete({ where: { id } });
    else return NextResponse.json({ error: "Unsupported delete operation." }, { status: 405 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Record cannot be deleted because it is referenced or no longer exists." }, { status: 409 }); }
}

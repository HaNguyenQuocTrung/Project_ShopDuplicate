import { NextRequest, NextResponse } from "next/server";
import { Prisma, ProductStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { parseProductImport, type NormalizedProduct } from "@/lib/admin/product-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugify(value: string) { return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
async function planImport(products: NormalizedProduct[]) {
  const errors: { row: number; message: string }[] = [];
  const plans: { product: NormalizedProduct; existingId?: string; categoryId?: string; category?: { name: string; slug: string } }[] = [];
  const duplicateSlugs = products.map((p) => p.slug).filter((slug, index, values) => values.indexOf(slug) !== index);
  for (const [index, product] of products.entries()) if (duplicateSlugs.includes(product.slug)) errors.push({ row: index + 1, message: `Slug "${product.slug}" appears more than once in the import.` });
  const allSkus = products.flatMap((p) => p.variants.map((v) => v.sku).filter((sku): sku is string => Boolean(sku)));
  const duplicateSkus = allSkus.filter((sku, index) => allSkus.indexOf(sku) !== index);
  for (const sku of new Set(duplicateSkus)) errors.push({ row: 0, message: `SKU "${sku}" appears more than once in the import.` });
  for (const [index, product] of products.entries()) {
    if (duplicateSlugs.includes(product.slug)) continue;
    const [bySlug, skuRows] = await Promise.all([
      prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } }),
      prisma.product.findMany({ where: { variants: { some: { sku: { in: product.variants.map((v) => v.sku).filter((v): v is string => Boolean(v)) } } } }, select: { id: true } }),
    ]);
    const skuIds = [...new Set(skuRows.map((row) => row.id))];
    if (skuIds.length > 1 || (bySlug && skuIds.some((id) => id !== bySlug.id))) { errors.push({ row: index + 1, message: `Slug or SKU matches conflicting existing products for "${product.name}".` }); continue; }
    const category = product.category ? (typeof product.category === "string" ? { name: product.category, slug: product.categorySlug || slugify(product.category) } : { name: product.category.name, slug: product.category.slug || product.categorySlug || slugify(product.category.name) }) : undefined;
    let categoryId: string | undefined;
    if (category) {
      const existingCategory = await prisma.category.findUnique({ where: { slug: category.slug }, select: { id: true } });
      if (existingCategory) categoryId = existingCategory.id;
    }
    plans.push({ product, existingId: bySlug?.id ?? skuIds[0], categoryId, category });
  }
  return { plans, errors };
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  const payload = body as { format?: unknown; content?: unknown; mode?: unknown };
  const format = payload.format === "csv" ? "csv" : payload.format === "json" ? "json" : null;
  if (!format || typeof payload.content !== "string" || !["dryRun", "upsert"].includes(String(payload.mode))) return NextResponse.json({ error: "Provide format, string content, and mode (dryRun or upsert)." }, { status: 400 });
  if (payload.content.length > 5_000_000) return NextResponse.json({ error: "Import files must be 5 MB or smaller." }, { status: 413 });
  const parsed = parseProductImport(payload.content, format);
  if (parsed.errors.length) return NextResponse.json({ error: "Import validation failed.", errors: parsed.errors }, { status: 400 });
  try {
    const preview = await planImport(parsed.products);
    if (preview.errors.length) return NextResponse.json({ error: "Import conflicts must be resolved before continuing.", errors: preview.errors }, { status: 400 });
    const created = preview.plans.filter((plan) => !plan.existingId).length;
    const updated = preview.plans.length - created;
    if (payload.mode === "dryRun") return NextResponse.json({ ok: true, dryRun: true, total: preview.plans.length, created, updated, errors: [] });
    const result = await prisma.$transaction(async (tx) => {
      let createdCount = 0; let updatedCount = 0;
      for (const plan of preview.plans) {
        const p = plan.product;
        let categoryId = plan.categoryId;
        if (plan.category) {
          const category = await tx.category.upsert({ where: { slug: plan.category.slug }, create: { name: plan.category.name, slug: plan.category.slug, isActive: true }, update: { name: plan.category.name } });
          categoryId = category.id;
        }
        const price = p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : p.price;
        const stock = p.variants.reduce((sum, v) => sum + v.stock, 0);
        const status: ProductStatus = p.status === "DRAFT" ? "DRAFT" : p.status === "OUT_OF_STOCK" || stock === 0 ? "OUT_OF_STOCK" : "ACTIVE";
        const productData = { name: p.name, slug: p.slug, description: p.description, price, stock, status, categoryId: categoryId ?? null, publishedAt: status === "DRAFT" ? null : new Date() };
        const product = plan.existingId ? await tx.product.update({ where: { id: plan.existingId }, data: productData }) : await tx.product.create({ data: productData });
        if (plan.existingId) updatedCount++; else createdCount++;
        const current = await tx.productVariant.findMany({ where: { productId: product.id }, select: { id: true, sku: true, label: true } });
        const retainedIds: string[] = [];
        for (const v of p.variants) {
          const existing = v.sku ? current.find((item) => item.sku === v.sku) : current.find((item) => !item.sku && item.label === v.label);
          const data = { sku: v.sku || null, label: v.label, price: v.price, stock: v.stock, isActive: true };
          if (existing) { await tx.productVariant.update({ where: { id: existing.id }, data }); retainedIds.push(existing.id); }
          else await tx.productVariant.create({ data: { ...data, productId: product.id } });
        }
        const removed = current.filter((variant) => !retainedIds.includes(variant.id));
        for (const variant of removed) {
          const [used, inventoryHistory] = await Promise.all([tx.orderItem.count({ where: { variantId: variant.id } }), tx.inventoryMovement.count({ where: { variantId: variant.id } })]);
          if (used || inventoryHistory) await tx.productVariant.update({ where: { id: variant.id }, data: { isActive: false } });
          else await tx.productVariant.delete({ where: { id: variant.id } });
        }
        await tx.productImage.deleteMany({ where: { productId: product.id } });
        if (p.images.length) await tx.productImage.createMany({ data: p.images.map((url, index) => ({ productId: product.id, url, sortOrder: index, isPrimary: index === 0 })) });
      }
      return { created: createdCount, updated: updatedCount };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ ok: true, ...result, total: result.created + result.updated });
  } catch (error) {
    console.error("Product import failed", error);
    return NextResponse.json({ error: "Import failed; no catalog changes were committed. Check slug/SKU uniqueness and category references." }, { status: 409 });
  }
}

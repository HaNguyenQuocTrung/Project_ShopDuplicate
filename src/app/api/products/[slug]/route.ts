import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { asPairs, productAvailability } from "@/lib/commerce/types";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const row = await prisma.product.findFirst({ where: { slug, status: "ACTIVE" }, include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { price: "asc" } } } });
  if (!row) return NextResponse.json({ error: "Không tìm thấy sản phẩm." }, { status: 404 });
  const variants = row.variants.map((v) => ({ id: v.id, sku: v.sku, name: v.name, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock, availability: v.availability, attributes: asPairs(v.attributes) }));
  const prices = variants.map((v) => v.price);
  return NextResponse.json({ id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, attributes: asPairs(row.attributes), category: row.category, images: row.images, variants, minPrice: Math.min(...prices), maxPrice: Math.max(...prices), availability: productAvailability(variants) });
}

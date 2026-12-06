import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productAvailability } from "@/lib/commerce/types";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const row = await prisma.product.findFirst({ where: { slug, status: { in: ["ACTIVE", "OUT_OF_STOCK"] } }, include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { price: "asc" } } } });
  if (!row) return NextResponse.json({ error: "Không tìm thấy sản phẩm." }, { status: 404 });
  const variants = row.variants.map((v) => ({ id: v.id, sku: v.sku, label: v.label, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock }));
  const prices = variants.length ? variants.map((v) => v.price) : [row.price];
  return NextResponse.json({ id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, category: row.category, images: row.images, variants, minPrice: Math.min(...prices), maxPrice: Math.max(...prices), availability: row.status === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : productAvailability(variants) });
}

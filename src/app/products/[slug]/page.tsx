import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/product-detail";
import { prisma } from "@/lib/prisma";
import { productAvailability } from "@/lib/commerce/types";
export const dynamic = "force-dynamic";
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = await prisma.product.findFirst({ where: { slug, status: { in: ["ACTIVE", "OUT_OF_STOCK"] } }, include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { price: "asc" } } } });
  if (!row || !row.variants.length) notFound();
  const variants = row.variants.map((v) => ({ id: v.id, sku: v.sku, label: v.label, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock })); const prices = variants.length ? variants.map((v) => v.price) : [row.price];
  const product = { id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, isFeatured: row.isFeatured, status: row.status as "ACTIVE" | "OUT_OF_STOCK", createdAt: row.createdAt.toISOString(), category: row.category ? { id: row.category.id, name: row.category.name, slug: row.category.slug } : null, images: row.images, variants, minPrice: Math.min(...prices), maxPrice: Math.max(...prices), availability: row.status === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : productAvailability(variants) };
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><ProductDetail product={product} /></div>;
}

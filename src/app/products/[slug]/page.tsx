import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/product-detail";
import { prisma } from "@/lib/prisma";
import { asPairs, productAvailability } from "@/lib/commerce/types";
export const dynamic = "force-dynamic";
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = await prisma.product.findFirst({ where: { slug, status: "ACTIVE" }, include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, orderBy: { price: "asc" } } } });
  if (!row || !row.variants.length) notFound();
  const variants = row.variants.map((v) => ({ id: v.id, sku: v.sku, name: v.name, price: v.price, compareAtPrice: v.compareAtPrice, stock: v.stock, availability: v.availability, attributes: asPairs(v.attributes) })); const prices = variants.map((v) => v.price);
  const product = { id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, isFeatured: row.isFeatured, createdAt: row.createdAt.toISOString(), category: { id: row.category.id, name: row.category.name, slug: row.category.slug }, images: row.images, attributes: asPairs(row.attributes), variants, minPrice: Math.min(...prices), maxPrice: Math.max(...prices), availability: productAvailability(variants) };
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><ProductDetail product={product} /></div>;
}

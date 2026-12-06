import { prisma } from "@/lib/prisma";
import { productAvailability, type CatalogProduct } from "./types";

const include = { category: true, images: { orderBy: { sortOrder: "asc" as const } }, variants: { where: { isActive: true }, orderBy: { price: "asc" as const } } };
export async function getCatalogProducts(searchTerm = "") {
  const term = searchTerm.trim();
  const rows = await prisma.product.findMany({
    where: { status: { in: ["ACTIVE", "OUT_OF_STOCK"] }, ...(term ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { code: { contains: term, mode: "insensitive" } }, { variants: { some: { isActive: true, sku: { contains: term, mode: "insensitive" } } } }] } : {}) },
    include, orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
  });
  return rows.map((row): CatalogProduct => {
    const variants = row.variants.map((variant) => ({ id: variant.id, sku: variant.sku, label: variant.label, price: variant.price, compareAtPrice: variant.compareAtPrice, stock: variant.stock }));
    const prices = variants.length ? variants.map((variant) => variant.price) : [row.price];
    return { id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, isFeatured: row.isFeatured, status: row.status as "ACTIVE" | "OUT_OF_STOCK", createdAt: row.createdAt.toISOString(), category: row.category ? { id: row.category.id, name: row.category.name, slug: row.category.slug } : null, images: row.images.map(({ id, url, alt, isPrimary }) => ({ id, url, alt, isPrimary })), variants, minPrice: prices.length ? Math.min(...prices) : 0, maxPrice: prices.length ? Math.max(...prices) : 0, availability: row.status === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : productAvailability(variants) };
  });
}

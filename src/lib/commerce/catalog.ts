import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { asPairs, productAvailability, type CatalogProduct } from "./types";

const include = { category: true, images: { orderBy: { sortOrder: "asc" as const } }, variants: { where: { isActive: true }, orderBy: { price: "asc" as const } } };
export async function getCatalogProducts(searchTerm = "") {
  const term = searchTerm.trim();
  let matchingIds: string[] | undefined;
  if (term) {
    const pattern = `%${term}%`;
    const matches = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT p."id"
      FROM "Product" p
      WHERE p."status" = 'ACTIVE'
        AND (
          p."name" ILIKE ${pattern}
          OR p."code" ILIKE ${pattern}
          OR p."attributes"::text ILIKE ${pattern}
          OR EXISTS (
            SELECT 1 FROM "ProductVariant" v
            WHERE v."productId" = p."id" AND v."isActive" = true
              AND (v."sku" ILIKE ${pattern} OR v."attributes"::text ILIKE ${pattern})
          )
        )
    `);
    matchingIds = matches.map((match) => match.id);
    if (!matchingIds.length) return [];
  }
  const rows = await prisma.product.findMany({ where: { status: "ACTIVE", category: { isActive: true }, ...(matchingIds ? { id: { in: matchingIds } } : {}) }, include, orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }] });
  return rows.map((row): CatalogProduct => {
    const variants = row.variants.map((variant) => ({ id: variant.id, sku: variant.sku, name: variant.name, price: variant.price, compareAtPrice: variant.compareAtPrice, stock: variant.stock, availability: variant.availability, attributes: asPairs(variant.attributes) }));
    const prices = variants.map((variant) => variant.price);
    return { id: row.id, name: row.name, slug: row.slug, code: row.code, description: row.description, shortDescription: row.shortDescription, isFeatured: row.isFeatured, createdAt: row.createdAt.toISOString(), category: { id: row.category.id, name: row.category.name, slug: row.category.slug }, images: row.images.map(({ id, url, alt, isPrimary }) => ({ id, url, alt, isPrimary })), attributes: asPairs(row.attributes), variants, minPrice: prices.length ? Math.min(...prices) : 0, maxPrice: prices.length ? Math.max(...prices) : 0, availability: productAvailability(variants) };
  });
}
export async function getDynamicFacets(categorySlug?: string) {
  const products = await prisma.product.findMany({ where: { status: "ACTIVE", ...(categorySlug ? { category: { slug: categorySlug } } : {}) }, select: { attributes: true, variants: { where: { isActive: true }, select: { attributes: true } } } });
  const values = new Map<string, Set<string>>();
  for (const product of products) for (const pair of [...asPairs(product.attributes), ...product.variants.flatMap((variant) => asPairs(variant.attributes))]) {
    if (!values.has(pair.name)) values.set(pair.name, new Set());
    values.get(pair.name)!.add(pair.value);
  }
  return [...values.entries()].sort(([a], [b]) => a.localeCompare(b, "vi")).map(([name, set]) => ({ name, values: [...set].sort((a, b) => a.localeCompare(b, "vi")) }));
}

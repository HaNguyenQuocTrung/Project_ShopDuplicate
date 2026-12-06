export type CatalogVariant = { id: string; sku: string | null; label: string; price: number; compareAtPrice: number | null; stock: number };
export type CatalogProduct = { id: string; name: string; slug: string; code: string | null; description: string; shortDescription: string | null; isFeatured: boolean; status: "ACTIVE" | "OUT_OF_STOCK"; createdAt: string; category: { id: string; name: string; slug: string } | null; images: { id: string; url: string; alt: string | null; isPrimary: boolean }[]; variants: CatalogVariant[]; minPrice: number; maxPrice: number; availability: "IN_STOCK" | "OUT_OF_STOCK" };
export function productAvailability(variants: { stock: number }[]): CatalogProduct["availability"] {
  return variants.some((variant) => variant.stock > 0) ? "IN_STOCK" : "OUT_OF_STOCK";
}

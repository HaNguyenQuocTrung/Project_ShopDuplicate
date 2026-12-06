export type AttributePair = { name: string; value: string };
export type CatalogVariant = { id: string; sku: string; name: string; price: number; compareAtPrice: number | null; stock: number; availability: "IN_STOCK" | "PREORDER" | "OUT_OF_STOCK"; attributes: AttributePair[] };
export type CatalogProduct = { id: string; name: string; slug: string; code: string; description: string; shortDescription: string | null; isFeatured: boolean; createdAt: string; category: { id: string; name: string; slug: string }; images: { id: string; url: string; alt: string | null; isPrimary: boolean }[]; attributes: AttributePair[]; variants: CatalogVariant[]; minPrice: number; maxPrice: number; availability: "IN_STOCK" | "PREORDER" | "OUT_OF_STOCK" };
export function asPairs(value: unknown): AttributePair[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => entry && typeof entry === "object" && "name" in entry && "value" in entry ? [{ name: String(entry.name), value: String(entry.value) }] : []);
}
export function productAvailability(variants: { availability: string; stock: number }[]): CatalogProduct["availability"] {
  if (variants.some((variant) => variant.stock > 0 && variant.availability === "IN_STOCK")) return "IN_STOCK";
  if (variants.some((variant) => variant.availability === "PREORDER")) return "PREORDER";
  return "OUT_OF_STOCK";
}

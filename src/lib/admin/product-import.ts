import { z } from "zod";

const safeImage = z.string().trim().min(1).max(2048).refine((value) => {
  if (/^[\u0000-\u001f\u007f]|[\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.includes("..") && !value.includes("\\");
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}, "Use an HTTP(S) image URL or a safe site-relative path.");
const variantSchema = z.object({ sku: z.string().trim().max(100).optional().nullable(), label: z.string().trim().min(1).max(160).default("Default"), price: z.coerce.number().int().nonnegative(), stock: z.coerce.number().int().nonnegative() }).strict();
const categorySchema = z.union([z.string().trim().min(1).max(120), z.object({ name: z.string().trim().min(1).max(120), slug: z.string().trim().min(1).max(140).optional() }).strict()]);
export const importProductSchema = z.object({
  name: z.string().trim().min(1).max(200), slug: z.string().trim().min(1).max(220).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase URL slug with hyphens."),
  description: z.string().max(20000).default(""), images: z.array(safeImage).max(30).default([]), category: categorySchema.optional(), categorySlug: z.string().trim().max(140).optional(),
  price: z.coerce.number().int().nonnegative().default(0), stock: z.coerce.number().int().nonnegative().default(0), status: z.enum(["ACTIVE", "DRAFT", "OUT_OF_STOCK"]).default("DRAFT"),
  variants: z.array(variantSchema).max(100).optional(), sku: z.string().trim().max(100).optional().nullable(), variantLabel: z.string().trim().min(1).max(160).optional(), variantPrice: z.coerce.number().int().nonnegative().optional(), variantStock: z.coerce.number().int().nonnegative().optional(),
}).strict().superRefine((p, ctx) => {
  if (p.variants?.length && (p.sku || p.variantPrice !== undefined || p.variantStock !== undefined)) ctx.addIssue({ code: "custom", message: "Use either variants or flat sku/variantPrice/variantStock fields, not both." });
});
export type ImportProduct = z.infer<typeof importProductSchema>;
export type NormalizedProduct = Omit<ImportProduct, "sku" | "variantLabel" | "variantPrice" | "variantStock"> & { category?: { name: string; slug?: string } | string; variants: z.infer<typeof variantSchema>[] };

function parseCsvRows(input: string): { rows: Record<string, string>[]; errors: string[] } {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < input.length; i++) { const ch = input[i];
    if (quoted) { if (ch === '"' && input[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"' && cell.length === 0) quoted = true; else if (ch === ",") { row.push(cell); cell = ""; } else if (ch === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += ch;
  }
  if (quoted) return { rows: [], errors: ["CSV contains an unclosed quoted field."] };
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  const nonEmpty = rows.filter((r) => r.some((v) => v.trim())); if (!nonEmpty.length) return { rows: [], errors: ["CSV file is empty."] };
  const headers = nonEmpty[0].map((h) => h.trim()); if (new Set(headers).size !== headers.length || headers.some((h) => !h)) return { rows: [], errors: ["CSV headers must be non-empty and unique."] };
  return { rows: nonEmpty.slice(1).map((values) => Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]))), errors: [] };
}
const num = (value: string, fallback?: number) => value.trim() === "" ? fallback : Number(value);
const splitImages = (value: string) => value.trim() ? value.split("|").map((v) => v.trim()).filter(Boolean) : [];
export function parseProductImport(input: unknown, format: "json" | "csv") {
  const errors: { row: number; message: string }[] = []; let candidates: unknown[] = []; let candidateRows: number[] = [];
  if (format === "json") {
    try { const parsed = typeof input === "string" ? JSON.parse(input) : input; candidates = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === "object" && Array.isArray((parsed as { products?: unknown }).products) ? (parsed as { products: unknown[] }).products : []); candidateRows = candidates.map((_, index) => index + 1); if (!candidates.length) errors.push({ row: 0, message: "JSON must be an array of products or an object with a products array." }); }
    catch { errors.push({ row: 0, message: "Invalid JSON document." }); }
  } else {
    const parsed = parseCsvRows(String(input ?? "")); errors.push(...parsed.errors.map((message) => ({ row: 0, message })));
    const grouped = new Map<string, { product: Record<string, unknown>; variants: Record<string, unknown>[]; firstRow: number }>();
    parsed.rows.forEach((r, index) => { const rowNo = index + 2; if (!r.name?.trim() || !r.slug?.trim()) { errors.push({ row: rowNo, message: "name and slug are required." }); return; }
      const key = r.slug.trim(); let group = grouped.get(key);
      const variantPrice = num(r.variantPrice ?? "", num(r.price ?? "", 0)); const variantStock = num(r.variantStock ?? "", num(r.stock ?? "", 0));
      const variant = { sku: r.sku?.trim() || null, label: r.variantLabel?.trim() || "Default", price: variantPrice, stock: variantStock };
      if (!group) { const category = r.category?.trim() ? (r.categorySlug?.trim() ? { name: r.category.trim(), slug: r.categorySlug.trim() } : r.category.trim()) : undefined;
        group = { product: { name: r.name, slug: r.slug, description: r.description ?? "", images: splitImages(r.images ?? ""), ...(category ? { category } : {}), price: num(r.price ?? "", 0), stock: num(r.stock ?? "", 0), status: r.status?.trim() || "DRAFT" }, variants: [], firstRow: rowNo }; grouped.set(key, group); }
      group.variants.push(variant);
    });
    candidates = [...grouped.values()].map((g) => ({ ...g.product, variants: g.variants })); candidateRows = [...grouped.values()].map((g) => g.firstRow);
  }
  const products: NormalizedProduct[] = [];
  candidates.forEach((candidate, index) => { const parsed = importProductSchema.safeParse(candidate); if (!parsed.success) { errors.push({ row: candidateRows[index] ?? index + 1, message: parsed.error.issues.map((issue) => `${issue.path.join(".") || "product"}: ${issue.message}`).join("; ") }); return; }
    const p = parsed.data; const category = typeof p.category === "string" ? p.category : p.category;
    const variants = p.variants?.length ? p.variants : (p.sku || p.variantPrice !== undefined || p.variantStock !== undefined ? [{ sku: p.sku ?? null, label: p.variantLabel ?? "Default", price: p.variantPrice ?? p.price, stock: p.variantStock ?? p.stock }] : [{ sku: null, label: "Default", price: p.price, stock: p.stock }]);
    products.push({ ...p, category, variants });
  });
  return { products, errors };
}
export function csvEscape(value: unknown): string { const text = String(value ?? ""); return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; }
export function productsToCsv(products: Array<{ name: string; slug: string; description: string; images: { url: string }[]; category: { name: string; slug: string } | null; price: number; stock: number; status: string; variants: { sku: string | null; label: string; price: number; stock: number }[] }>) {
  const headers = ["name", "slug", "description", "images", "category", "categorySlug", "price", "stock", "status", "sku", "variantLabel", "variantPrice", "variantStock"];
  const lines = [headers.join(",")];
  for (const p of products) for (const v of p.variants.length ? p.variants : [{ sku: null, label: "Default", price: p.price, stock: p.stock }]) lines.push([p.name,p.slug,p.description,p.images.map((i) => i.url).join("|"),p.category?.name ?? "",p.category?.slug ?? "",p.price,p.stock,p.status,v.sku,v.label,v.price,v.stock].map(csvEscape).join(","));
  return lines.join("\r\n");
}
export const PRODUCT_CSV_TEMPLATE = "name,slug,description,images,category,categorySlug,price,stock,status,sku,variantLabel,variantPrice,variantStock\nExample T-Shirt,example-t-shirt,Soft cotton T-shirt,https://example.com/shirt.jpg,Clothing,clothing,199000,10,ACTIVE,TSHIRT-S,Small,199000,5\nExample T-Shirt,example-t-shirt,Soft cotton T-shirt,https://example.com/shirt.jpg,Clothing,clothing,199000,10,ACTIVE,TSHIRT-M,Medium,199000,5";
export const PRODUCT_JSON_TEMPLATE = [{ name: "Example T-Shirt", slug: "example-t-shirt", description: "Soft cotton T-shirt", images: ["https://example.com/shirt.jpg"], category: { name: "Clothing", slug: "clothing" }, price: 199000, stock: 10, status: "ACTIVE", variants: [{ sku: "TSHIRT-S", label: "Small", price: 199000, stock: 5 }, { sku: "TSHIRT-M", label: "Medium", price: 199000, stock: 5 }] }];

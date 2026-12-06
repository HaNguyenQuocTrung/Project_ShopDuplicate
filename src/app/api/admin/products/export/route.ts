import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { productsToCsv } from "@/lib/admin/product-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const format = request.nextUrl.searchParams.get("format") ?? "json";
  if (format !== "json" && format !== "csv") return NextResponse.json({ error: "format must be json or csv." }, { status: 400 });
  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({ include: { category: { select: { name: true, slug: true } }, images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "asc" } }),
      prisma.category.findMany({ select: { name: true, slug: true }, orderBy: { sortOrder: "asc" } }),
    ]);
    const clean = products.map((product) => ({ name: product.name, slug: product.slug, description: product.description, images: product.images.map((image) => image.url), category: product.category, price: product.price, stock: product.stock, status: product.status, variants: product.variants.map((variant) => ({ sku: variant.sku, label: variant.label, price: variant.price, stock: variant.stock })) }));
    if (format === "csv") return new NextResponse(productsToCsv(products), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="products.csv"', "Cache-Control": "no-store" } });
    return new NextResponse(JSON.stringify({ products: clean, categories }, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="products.json"', "Cache-Control": "no-store" } });
  } catch (error) { console.error("Product export failed", error); return NextResponse.json({ error: "Unable to export products." }, { status: 500 }); }
}

import { NextRequest, NextResponse } from "next/server";
import { getCatalogProducts } from "@/lib/commerce/catalog";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim();
    const category = params.get("category") ?? "";
    const min = Math.max(0, Number(params.get("min") ?? 0));
    const max = params.get("max") ? Math.max(0, Number(params.get("max"))) : Number.POSITIVE_INFINITY;
    const sort = params.get("sort") ?? "newest";
    const page = Math.max(1, Number(params.get("page") ?? 1));
    const limit = Math.min(48, Math.max(1, Number(params.get("limit") ?? 12)));
    const products = await getCatalogProducts(q);
    const filtered = products.filter((product) => (!category || product.category?.slug === category) && product.maxPrice >= min && product.minPrice <= max);
    if (sort === "price-asc") filtered.sort((a, b) => a.minPrice - b.minPrice);
    else if (sort === "price-desc") filtered.sort((a, b) => b.minPrice - a.minPrice);
    else if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    else if (sort === "newest") filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);
    const categories = await prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, imageUrl: true, _count: { select: { products: { where: { status: { in: ["ACTIVE", "OUT_OF_STOCK"] } } } } } } });
    return NextResponse.json({ items, total, page, limit, hasMore: page * limit < total, categories });
  } catch (error) { console.error("Catalog API error", error); return NextResponse.json({ error: "Unable to load products." }, { status: 500 }); }
}

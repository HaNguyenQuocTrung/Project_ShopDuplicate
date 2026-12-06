import { NextRequest, NextResponse } from "next/server";
import { getCatalogProducts, getDynamicFacets } from "@/lib/commerce/catalog";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim().toLocaleLowerCase("vi");
    const category = params.get("category") ?? "";
    const stock = params.get("stock") ?? "";
    const min = Math.max(0, Number(params.get("min") ?? 0));
    const maxParam = params.get("max");
    const max = maxParam ? Math.max(0, Number(maxParam)) : Number.POSITIVE_INFINITY;
    const sort = params.get("sort") ?? "newest";
    const page = Math.max(1, Number(params.get("page") ?? 1));
    const limit = Math.min(48, Math.max(1, Number(params.get("limit") ?? 12)));
    const facets = await getDynamicFacets(category || undefined);
    const products = await getCatalogProducts(q);
    const filtered = products.filter((product) => {
      const searchable = [product.name, product.code, ...product.variants.map((v) => v.sku), ...product.attributes.flatMap((a) => [a.name, a.value]), ...product.variants.flatMap((v) => v.attributes.flatMap((a) => [a.name, a.value]))].join(" ").toLocaleLowerCase("vi");
      if (q && !searchable.includes(q)) return false;
      if (category && product.category.slug !== category) return false;
      if (product.maxPrice < min || product.minPrice > max) return false;
      if (stock && product.availability !== stock) return false;
      for (const facet of facets) {
        const selected = params.getAll(`attr:${facet.name}`);
        if (selected.length) {
          const pairs = [...product.attributes, ...product.variants.flatMap((v) => v.attributes)];
          if (!selected.some((value) => pairs.some((pair) => pair.name === facet.name && pair.value === value))) return false;
        }
      }
      return true;
    });
    if (sort === "price-asc") filtered.sort((a, b) => a.minPrice - b.minPrice);
    else if (sort === "price-desc") filtered.sort((a, b) => b.minPrice - a.minPrice);
    else if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    else if (sort === "popular") filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);
    const categories = await (await import("@/lib/prisma")).prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, imageUrl: true, _count: { select: { products: { where: { status: "ACTIVE" } } } } } });
    return NextResponse.json({ items, total, page, limit, hasMore: page * limit < total, facets, categories });
  } catch (error) {
    console.error("Catalog API error", error);
    return NextResponse.json({ error: "Không thể tải danh mục sản phẩm." }, { status: 500 });
  }
}

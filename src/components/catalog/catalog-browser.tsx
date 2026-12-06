"use client";
import { useCallback, useEffect, useState } from "react";
import { ProductCard } from "./product-card";
import type { CatalogProduct } from "@/lib/commerce/types";
type Category = { id: string; name: string; slug: string; _count: { products: number } };
type Result = { items: CatalogProduct[]; total: number; hasMore: boolean; categories: Category[] };
const money = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export function CatalogBrowser({ initialQuery = "", initialCategory = "" }: { initialQuery?: string; initialCategory?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("newest");
  const [data, setData] = useState<Result>({ items: [], total: 0, hasMore: false, categories: [] });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const load = useCallback(async (nextPage: number, append: boolean) => {
    if (append) setMoreLoading(true); else setLoading(true);
    const params = new URLSearchParams({ q: query, category, min: min.replace(/\D/g, ""), max: max.replace(/\D/g, ""), sort, page: String(nextPage), limit: "12" });
    try {
      const response = await fetch(`/api/catalog?${params}`);
      const result = await response.json() as Result;
      setData((old) => ({ ...result, items: append ? [...old.items, ...(result.items ?? [])] : result.items ?? [] }));
      setPage(nextPage);
    } finally { setLoading(false); setMoreLoading(false); }
  }, [query, category, min, max, sort]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(1, false); }, 180); return () => window.clearTimeout(timer); }, [load]);
  return <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
    <aside className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div><h2 className="font-semibold">Categories</h2><div className="mt-3 space-y-2 text-sm"><button onClick={() => setCategory("")} className={`block w-full text-left ${!category ? "font-bold text-[var(--primary)]" : "text-[var(--muted)]"}`}>All products</button>{data.categories.map((item) => <button key={item.id} onClick={() => setCategory(item.slug)} className={`flex w-full justify-between text-left ${category === item.slug ? "font-bold text-[var(--primary)]" : "text-[var(--muted)]"}`}><span>{item.name}</span><span>{item._count.products}</span></button>)}</div></div>
      <div><h2 className="font-semibold">Price range (VND)</h2><div className="mt-3 grid grid-cols-2 gap-2"><input inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={min ? money.format(Number(min)) : ""} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} className="min-w-0 w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-2 text-sm" /><input inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={max ? money.format(Number(max)) : ""} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} className="min-w-0 w-full rounded-lg border border-[var(--border)] bg-transparent px-2 py-2 text-sm" /></div></div>
      <button onClick={() => { setQuery(""); setCategory(""); setMin(""); setMax(""); setSort("newest"); }} className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold">Clear filters</button>
    </aside>
    <section><div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><p className="text-sm text-[var(--muted)]">{data.total} products</p><input aria-label="Search products" placeholder="Search by product name or SKU" value={query} onChange={(e) => setQuery(e.target.value)} className="mt-2 w-full max-w-sm rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm" /></div><select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"><option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name A–Z</option></select></div>
      {loading ? <div className="py-20 text-center text-sm text-[var(--muted)]">Loading products…</div> : data.items.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{data.items.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="rounded-2xl border border-dashed border-[var(--border)] py-20 text-center text-[var(--muted)]"><p className="text-lg font-semibold">No products available yet</p><p className="mt-2 text-sm">Add products in Admin or adjust your search.</p></div>}
      {data.hasMore && <div className="mt-8 text-center"><button disabled={moreLoading} onClick={() => void load(page + 1, true)} className="button-primary">{moreLoading ? "Loading…" : "Load more"}</button></div>}</section>
  </div>;
}

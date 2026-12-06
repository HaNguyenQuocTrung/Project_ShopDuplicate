import { Suspense } from "react";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { shopConfig } from "@/config/shop.config";
export const metadata = { title: `Shop | ${shopConfig.shopName}` };
export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">Cửa hàng</p><h1 className="mt-2 text-3xl font-bold">Products</h1><p className="mt-2 text-sm text-[var(--muted)]">Browse the products available in our store.</p></div><Suspense fallback={<p className="py-20 text-center text-[var(--muted)]">Đang tải danh mục...</p>}><CatalogBrowser initialQuery={params.q ?? ""} initialCategory={params.category ?? ""} /></Suspense></div>;
}

import { Suspense } from "react";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";
export const metadata = { title: "Danh mục sản phẩm" };
export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">Cửa hàng</p><h1 className="mt-2 text-3xl font-bold">Tất cả sản phẩm</h1><p className="mt-2 text-sm text-[var(--muted)]">Khám phá bộ sưu tập và tìm món đồ yêu thích của bạn.</p></div><Suspense fallback={<p className="py-20 text-center text-[var(--muted)]">Đang tải danh mục...</p>}><CatalogBrowser initialQuery={params.q ?? ""} initialCategory={params.category ?? ""} /></Suspense></div>;
}

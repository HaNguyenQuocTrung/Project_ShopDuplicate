import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function AdminHome() {
  const [revenue, totalOrders, productCount, lowStockCount] = await Promise.all([
    prisma.order.aggregate({ where: { paymentStatus: "PAID", status: { not: "CANCELLED" } }, _sum: { total: true } }),
    prisma.order.count(),
    prisma.product.count(),
    prisma.productVariant.count({ where: { isActive: true, stock: { lte: 5 } } }),
  ]);
  const cards = [
    { label: "Total revenue", value: `${(revenue._sum.total ?? 0).toLocaleString("vi-VN")} ₫` },
    { label: "Total orders", value: totalOrders },
    { label: "Low-stock variants", value: lowStockCount },
  ];
  return <div className="space-y-8">
    <div><h2 className="text-2xl font-semibold">Store overview</h2><p className="mt-1 text-sm text-neutral-500">A live summary of your store activity.</p></div>
    <div className="grid gap-4 sm:grid-cols-3">{cards.map((card) => <article key={card.label} className="rounded-xl border border-neutral-200 bg-white p-5"><p className="text-sm text-neutral-500">{card.label}</p><p className="mt-2 text-2xl font-semibold">{card.value}</p></article>)}</div>
    {productCount === 0 && <section className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center"><h3 className="text-xl font-semibold">Add your first product</h3><p className="mt-2 text-sm text-neutral-500">Your store is ready. Create a product to start building your catalog.</p><Link href="/admin/products" className="mt-5 inline-flex rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white">Add product</Link></section>}
    <div className="flex flex-wrap gap-3"><Link href="/admin/products" className="rounded-lg border px-4 py-3 text-sm font-medium">Manage products</Link><Link href="/admin/categories" className="rounded-lg border px-4 py-3 text-sm font-medium">Manage categories</Link><Link href="/admin/orders" className="rounded-lg border px-4 py-3 text-sm font-medium">Manage orders</Link><Link href="/admin/settings" className="rounded-lg border px-4 py-3 text-sm font-medium">Store settings</Link></div>
  </div>;
}

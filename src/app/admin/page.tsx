import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function AdminHome() {
  // This is evaluated per dynamic server request to define the rolling analytics window.
  // eslint-disable-next-line react-hooks/purity
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const [revenue, pending, newOrders, topProducts, lowStock, categoryCount, productCount, couponCount] = await Promise.all([
    prisma.order.aggregate({ where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } }, _sum: { total: true } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.orderItem.groupBy({ by: ["productName"], _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    prisma.productVariant.findMany({ where: { isActive: true, availability: "IN_STOCK", stock: { lte: 5 } }, include: { product: { select: { name: true } } }, orderBy: { stock: "asc" }, take: 8 }),
    prisma.category.count(), prisma.product.count(), prisma.coupon.count(),
  ]);
  const cards = [{ label: "Paid revenue", value: `${(revenue._sum.total ?? 0).toLocaleString("vi-VN")} ₫` }, { label: "Pending orders", value: pending }, { label: "Orders · last 30 days", value: newOrders }, { label: "Products / categories", value: `${productCount} / ${categoryCount}` }, { label: "Coupons", value: couponCount }];
  return <div className="space-y-8"><div><h2 className="text-2xl font-semibold">Analytics overview</h2><p className="mt-1 text-sm text-neutral-500">Live operational metrics from the store database.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{cards.map(card => <article key={card.label} className="rounded-xl border border-neutral-200 bg-white p-5"><p className="text-sm text-neutral-500">{card.label}</p><p className="mt-2 text-2xl font-semibold">{card.value}</p></article>)}</div><div className="grid gap-6 lg:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h3 className="mb-4 font-semibold">Top-selling products</h3>{topProducts.length ? topProducts.map((item, i) => <div key={`${item.productName}-${i}`} className="flex justify-between border-t py-3 text-sm"><span>{item.productName}</span><strong>{item._sum.quantity ?? 0} sold</strong></div>) : <p className="text-sm text-neutral-500">No sales recorded yet.</p>}</section><section className="rounded-xl border bg-white p-5"><h3 className="mb-4 font-semibold">Low-stock variants · 5 or fewer</h3>{lowStock.length ? lowStock.map(v => <div key={v.id} className="flex justify-between border-t py-3 text-sm"><span>{v.product.name}<small className="block text-neutral-500">{v.name} · {v.sku}</small></span><strong className="text-amber-700">{v.stock} left</strong></div>) : <p className="text-sm text-neutral-500">No low-stock variants.</p>}</section></div></div>;
}

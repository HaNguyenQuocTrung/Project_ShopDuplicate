import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shopConfig } from "@/config/shop.config";

export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fadmin");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (!user) redirect("/login?callbackUrl=%2Fadmin");
  if (user.role !== "ADMIN") redirect("/");
  return <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6"><header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-neutral-500">{shopConfig.shopName} administration</p><h1 className="text-2xl font-semibold">{shopConfig.shopName} · Admin</h1></div><nav className="flex flex-wrap gap-4 text-sm"><Link href="/admin">Overview</Link><Link href="/admin/categories">Categories</Link><Link href="/admin/products">Products</Link><Link href="/admin/orders">Orders</Link><Link href="/admin/settings">Settings</Link></nav></header>{children}</div>;
}

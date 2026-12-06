import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { shopConfig } from "@/config/shop.config";
export const metadata = { title: `Admin sign in | ${shopConfig.shopName}` };
export default function LoginPage() {
  return <div className="mx-auto max-w-md px-4 py-16"><div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7"><p className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">{shopConfig.shopName}</p><h1 className="mt-2 text-2xl font-bold">Administrator sign in</h1><p className="mt-2 text-sm text-[var(--muted)]">Sign in with the administrator credentials configured for this store.</p><div className="mt-7"><Suspense fallback={<p>Loading…</p>}><LoginForm /></Suspense></div></div></div>;
}

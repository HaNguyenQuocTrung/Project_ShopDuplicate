"use client";

import Link from "next/link";
import Image from "next/image";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { shopConfig } from "@/config/shop.public";
import { useCartStore } from "@/stores/cart.store";

const links = [{ href: "/", label: "Trang chủ" }, { href: "/shop", label: "Cửa hàng" }, { href: "/track-order", label: "Tra cứu đơn" }, { href: "/account/orders", label: "Tài khoản" }];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const openCart = useCartStore((state) => state.open);
  const count = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight"><Image alt="" src={shopConfig.brand.logoUrl} width={36} height={36} unoptimized className="h-9 w-9 rounded-xl object-contain" /><span>{shopConfig.brand.name}</span></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">{links.map((link) => <Link key={link.href} className="text-sm font-medium text-[var(--muted)] transition hover:text-[var(--foreground)]" href={link.href}>{link.label}</Link>)}</nav>
        <div className="flex items-center gap-2"><Link aria-label="Search products" className="icon-button hidden sm:inline-flex" href="/shop"><Search className="h-5 w-5" /></Link><button aria-label="Open cart" className="icon-button relative" onClick={openCart}><ShoppingBag className="h-5 w-5" />{count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-slate-950">{count}</span>}</button><button aria-label={mobileOpen ? "Close navigation" : "Open navigation"} className="icon-button md:hidden" onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button></div>
      </div>
      {mobileOpen && <nav aria-label="Mobile navigation" className="border-t border-[var(--border)] bg-[var(--surface)] p-4 md:hidden">{links.map((link) => <Link key={link.href} className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-[var(--surface-muted)]" href={link.href} onClick={() => setMobileOpen(false)}>{link.label}</Link>)}</nav>}
    </header>
  );
}

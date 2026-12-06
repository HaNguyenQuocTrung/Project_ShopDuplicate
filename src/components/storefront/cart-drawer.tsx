"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useCartStore } from "@/stores/cart.store";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function CartDrawer() {
  const { items, isOpen, close, setQuantity, removeItem } = useCartStore();
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <>
      {isOpen && <button aria-label="Close cart" className="fixed inset-0 z-40 bg-slate-950/45" onClick={close} />}
      <aside aria-label="Shopping cart" aria-modal={isOpen} aria-hidden={!isOpen} inert={!isOpen} role="dialog" className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl transition-transform duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5">
          <div className="flex items-center gap-2"><ShoppingBag className="h-5 w-5 text-[var(--primary)]" /><h2 className="text-lg font-semibold">Your cart <span className="text-sm font-normal text-[var(--muted)]">({items.length})</span></h2></div>
          <button aria-label="Close cart" className="icon-button" onClick={close}><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {items.length === 0 ? <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-[var(--muted)]"><ShoppingBag className="h-10 w-10" /><p>Your cart is waiting for something special.</p><button className="button-primary" onClick={close}>Continue shopping</button></div> : items.map((item) => (
            <article key={item.variantId} className="flex gap-3 border-b border-[var(--border)] pb-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-muted)]"><Image alt="" className="object-cover" fill sizes="80px" src={item.imageUrl} /></div>
              <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><div><h3 className="line-clamp-2 text-sm font-semibold">{item.name}</h3><p className="mt-1 text-xs text-[var(--muted)]">{item.variantName} · {item.sku}</p></div><button aria-label={`Remove ${item.name}`} className="text-[var(--muted)] hover:text-red-500" onClick={() => removeItem(item.variantId)}><Trash2 className="h-4 w-4" /></button></div>
                <div className="mt-3 flex items-center justify-between"><div className="flex items-center rounded-lg border border-[var(--border)]"><button aria-label="Decrease quantity" className="p-1.5" disabled={item.quantity <= 1} onClick={() => setQuantity(item.variantId, item.quantity - 1)}><Minus className="h-3.5 w-3.5" /></button><span className="min-w-7 text-center text-xs">{item.quantity}</span><button aria-label="Increase quantity" className="p-1.5" disabled={item.quantity >= item.stock} onClick={() => setQuantity(item.variantId, item.quantity + 1)}><Plus className="h-3.5 w-3.5" /></button></div><span className="text-sm font-semibold">{currency.format(item.unitPrice * item.quantity)}</span></div>
              </div>
            </article>
          ))}
        </div>
        {items.length > 0 && <div className="border-t border-[var(--border)] p-5"><div className="mb-4 flex justify-between text-base font-semibold"><span>Subtotal</span><span>{currency.format(subtotal)}</span></div><p className="mb-4 text-xs text-[var(--muted)]">Shipping and discounts are calculated at checkout.</p><a className="button-primary block w-full text-center" href="/checkout" onClick={close}>Proceed to checkout</a></div>}
      </aside>
    </>
  );
}

"use client";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import type { CatalogProduct } from "@/lib/commerce/types";
import { useCartStore } from "@/stores/cart.store";
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
export function ProductCard({ product }: { product: CatalogProduct }) {
  const add = useCartStore((state) => state.addItem);
  const variant = product.variants.find((v) => v.availability === "IN_STOCK" && v.stock > 0) ?? product.variants[0];
  const image = product.images[0]?.url ?? "/images/hero-placeholder.svg";
  return <article className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
    <Link href={`/products/${product.slug}`} className="block"><div className="relative aspect-[4/3] overflow-hidden bg-[var(--surface-muted)]"><Image src={image} alt={product.images[0]?.alt ?? product.name} fill sizes="(max-width:640px) 50vw,(max-width:1024px) 33vw,25vw" unoptimized className="object-cover transition duration-300 group-hover:scale-105" />{product.isFeatured && <span className="absolute left-3 top-3 rounded-full bg-[var(--primary)] px-3 py-1 text-[11px] font-semibold text-white">Nổi bật</span>}</div></Link>
    <div className="p-4"><p className="text-xs text-[var(--muted)]">{product.category.name} · {product.code}</p><Link href={`/products/${product.slug}`} className="mt-1 block min-h-12 font-semibold leading-6 hover:text-[var(--primary)]">{product.name}</Link><div className="mt-3 flex items-center justify-between gap-2"><div><p className="font-bold">{money.format(product.minPrice)}{product.maxPrice > product.minPrice ? " – " + money.format(product.maxPrice) : ""}</p><p className="mt-1 text-xs text-[var(--muted)]">{product.availability === "IN_STOCK" ? "Còn hàng" : product.availability === "PREORDER" ? "Pre-order" : "Hết hàng"}</p></div><button aria-label={`Thêm ${product.name} vào giỏ`} disabled={!variant || variant.availability === "OUT_OF_STOCK" || (variant.availability === "IN_STOCK" && variant.stock < 1)} className="icon-button shrink-0 bg-[var(--surface-muted)]" onClick={() => variant && add({ variantId: variant.id, productId: product.id, name: product.name, variantName: variant.name, sku: variant.sku, imageUrl: image, unitPrice: variant.price, stock: variant.stock, availability: variant.availability, attributes: variant.attributes })}><ShoppingBag className="h-5 w-5" /></button></div></div>
  </article>;
}

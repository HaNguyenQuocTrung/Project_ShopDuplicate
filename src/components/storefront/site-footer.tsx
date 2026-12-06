import Link from "next/link";
import { shopConfig } from "@/config/shop.config";
import { getPublicStoreSettings } from "@/server/store-settings";

export async function SiteFooter() {
  const settings = await getPublicStoreSettings();
  return <footer className="border-t border-[var(--border)] bg-[var(--surface)]"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8"><div><p className="font-semibold">{shopConfig.shopName}</p><p className="mt-1 max-w-md text-sm text-[var(--muted)]">{shopConfig.footer.description}</p></div><div className="flex flex-wrap gap-5 text-sm text-[var(--muted)]"><Link href="/shop">Shop</Link><Link href="/track-order">Order lookup</Link>{settings.contact.email && <a href={`mailto:${String(settings.contact.email)}`}>{String(settings.contact.email)}</a>}{settings.contact.phone && <a href={`tel:${String(settings.contact.phone)}`}>{String(settings.contact.phone)}</a>}{settings.contact.address && <span>{String(settings.contact.address)}</span>}{settings.contact.socialLinks?.facebook && <a href={String(settings.contact.socialLinks.facebook)} target="_blank" rel="noreferrer">Facebook</a>}{settings.contact.socialLinks?.instagram && <a href={String(settings.contact.socialLinks.instagram)} target="_blank" rel="noreferrer">Instagram</a>}</div><p className="text-xs text-[var(--muted)]">{shopConfig.footer.copyright.replace("{year}", String(new Date().getFullYear()))}</p></div></footer>;
}

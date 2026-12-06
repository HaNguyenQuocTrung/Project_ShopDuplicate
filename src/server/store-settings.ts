import "server-only";
import { prisma } from "@/lib/prisma";
import { shopConfig } from "@/config/shop.config";

export async function getEffectiveStoreSettings() {
  const rows = await prisma.storeSetting.findMany({ where: { key: { in: ["hero", "contact", "shipping", "payment"] } } });
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value as Record<string, unknown>]));
  return {
    hero: { ...shopConfig.hero, ...(stored.hero ?? {}), imageUrl: typeof stored.hero?.imageUrl === "string" && stored.hero.imageUrl ? stored.hero.imageUrl : shopConfig.hero.imageUrl },
    branding: { logoUrl: typeof stored.branding?.logoUrl === "string" && stored.branding.logoUrl ? stored.branding.logoUrl : shopConfig.logoUrl },
    contact: { ...shopConfig.contact, ...(stored.contact ?? {}) },
    shipping: { ...shopConfig.shipping, ...(stored.shipping ?? {}) },
    payment: { ...shopConfig.payment, bankId: process.env.BANK_ID ?? "", accountNumber: process.env.BANK_ACCOUNT_NUMBER ?? "", accountName: process.env.BANK_ACCOUNT_NAME ?? "", ...(stored.payment ?? {}) },
  };
}

export async function getPublicStoreSettings() {
  const settings = await getEffectiveStoreSettings();
  return { hero: settings.hero, branding: settings.branding, contact: settings.contact, shipping: settings.shipping, payment: { codEnabled: Boolean(settings.payment.codEnabled), vietQrEnabled: Boolean(settings.payment.vietQrEnabled) } };
}

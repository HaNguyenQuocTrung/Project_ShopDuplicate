import "server-only";
import { prisma } from "@/lib/prisma";
import { shopConfig } from "@/config/shop.config";

export async function getEffectiveStoreSettings() {
  const rows = await prisma.storeSetting.findMany({ where: { key: { in: ["hero", "contact", "shipping", "bankTransfer"] } } });
  const stored = Object.fromEntries(rows.map(row => [row.key, row.value as Record<string, unknown>]));
  return {
    hero: { ...shopConfig.hero, ...(stored.hero ?? {}) },
    contact: { ...shopConfig.contact, ...(stored.contact ?? {}) },
    shipping: { ...shopConfig.shipping, ...(stored.shipping ?? {}) },
    bankTransfer: { ...shopConfig.bankTransfer, ...(stored.bankTransfer ?? {}) },
  };
}

export async function getPublicStoreSettings() {
  const settings = await getEffectiveStoreSettings();
  return { hero: settings.hero, contact: settings.contact, shipping: settings.shipping, bankTransfer: { enabled: Boolean(settings.bankTransfer.enabled) } };
}

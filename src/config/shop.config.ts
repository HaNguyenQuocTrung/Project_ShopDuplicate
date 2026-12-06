export type ShopConfig = {
  shopSlug: string;
  shopName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  hero: { eyebrow: string; title: string; subtitle: string; imageUrl: string; ctaLabel: string; ctaHref: string };
  theme: { primaryColor: string; accentColor: string; defaultMode: "light" | "dark" };
  contact: { email: string; phone: string; address: string; socialLinks: { facebook: string; instagram: string } };
  footer: { description: string; copyright: string };
  payment: { codEnabled: boolean; vietQrEnabled: boolean };
  shipping: { freeShippingThreshold: number; defaultFee: number; policyUrl: string };
};

const env = (key: string, fallback: string) => process.env[key] ?? fallback;
const bool = (key: string, fallback: boolean) => process.env[key] === undefined ? fallback : process.env[key] === "true";
const shopName = env("NEXT_PUBLIC_SHOP_NAME", "Your Store");

// Store identity and public-facing defaults live in this one file. Environment variables override these values.
export const shopConfig: ShopConfig = {
  shopSlug: env("NEXT_PUBLIC_SHOP_SLUG", "my-store"),
  shopName,
  tagline: env("NEXT_PUBLIC_SHOP_TAGLINE", "A simple place to find what you need."),
  logoUrl: env("NEXT_PUBLIC_SHOP_LOGO_URL", "/images/logo.svg"),
  faviconUrl: env("NEXT_PUBLIC_SHOP_FAVICON_URL", "/images/logo.svg"),
  hero: {
    eyebrow: env("NEXT_PUBLIC_HERO_EYEBROW", "WELCOME"),
    title: env("NEXT_PUBLIC_HERO_TITLE", "Discover something new."),
    subtitle: env("NEXT_PUBLIC_HERO_SUBTITLE", "Browse our products and find the right fit for you."),
    imageUrl: env("NEXT_PUBLIC_HERO_IMAGE_URL", "/images/hero-placeholder.svg"),
    ctaLabel: env("NEXT_PUBLIC_HERO_CTA_LABEL", "Explore products"),
    ctaHref: env("NEXT_PUBLIC_HERO_CTA_HREF", "/shop"),
  },
  theme: {
    primaryColor: env("NEXT_PUBLIC_PRIMARY_COLOR", "#2563EB"),
    accentColor: env("NEXT_PUBLIC_ACCENT_COLOR", "#F59E0B"),
    defaultMode: env("NEXT_PUBLIC_THEME_MODE", "light") === "dark" ? "dark" : "light",
  },
  contact: {
    email: env("NEXT_PUBLIC_CONTACT_EMAIL", ""),
    phone: env("NEXT_PUBLIC_CONTACT_PHONE", ""),
    address: env("NEXT_PUBLIC_CONTACT_ADDRESS", ""),
    socialLinks: { facebook: env("NEXT_PUBLIC_FACEBOOK_URL", ""), instagram: env("NEXT_PUBLIC_INSTAGRAM_URL", "") },
  },
  footer: {
    description: env("NEXT_PUBLIC_FOOTER_DESCRIPTION", "Thank you for visiting our store."),
    copyright: env("NEXT_PUBLIC_FOOTER_COPYRIGHT", `© {year} ${shopName}`),
  },
  payment: { codEnabled: bool("NEXT_PUBLIC_COD_ENABLED", true), vietQrEnabled: bool("NEXT_PUBLIC_VIETQR_ENABLED", false) },
  shipping: {
    freeShippingThreshold: Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD ?? 1000000),
    defaultFee: Number(process.env.NEXT_PUBLIC_DEFAULT_SHIPPING_FEE ?? 30000),
    policyUrl: env("NEXT_PUBLIC_SHIPPING_POLICY_URL", "/shipping-policy"),
  },
};

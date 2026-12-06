import "server-only";

export type ShopConfig = {
  shopSlug: string;
  brand: {
    name: string;
    slogan: string;
    logoUrl: string;
    faviconUrl: string;
  };
  theme: {
    primaryColor: string;
    accentColor: string;
    defaultMode: "light" | "dark";
  };
  contact: {
    email: string;
    phone: string;
    address: string;
    facebookUrl: string;
    instagramUrl: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    imageUrl: string;
    ctaLabel: string;
    ctaHref: string;
  };
  footer: {
    description: string;
    copyright: string;
  };
  shipping: {
    freeShippingThreshold: number;
    defaultFee: number;
    policyUrl: string;
  };
  bankTransfer: {
    enabled: boolean;
    bankId: string;
    accountNumber: string;
    accountName: string;
  };
};

const env = (key: string, fallback: string) => process.env[key] ?? fallback;

export const shopConfig: ShopConfig = {
  shopSlug: env("NEXT_PUBLIC_SHOP_SLUG", "shop-demo"),
  brand: {
    name: env("NEXT_PUBLIC_SHOP_NAME", "Shop Demo"),
    slogan: env("NEXT_PUBLIC_SHOP_SLOGAN", "Find something you love."),
    logoUrl: env("NEXT_PUBLIC_SHOP_LOGO_URL", "/images/logo.svg"),
    faviconUrl: env("NEXT_PUBLIC_SHOP_FAVICON_URL", "/icon.svg"),
  },
  theme: {
    primaryColor: env("NEXT_PUBLIC_PRIMARY_COLOR", "#2563EB"),
    accentColor: env("NEXT_PUBLIC_ACCENT_COLOR", "#F59E0B"),
    defaultMode: env("NEXT_PUBLIC_THEME_MODE", "light") === "dark" ? "dark" : "light",
  },
  contact: {
    email: env("NEXT_PUBLIC_CONTACT_EMAIL", "hello@example.com"),
    phone: env("NEXT_PUBLIC_CONTACT_PHONE", ""),
    address: env("NEXT_PUBLIC_CONTACT_ADDRESS", ""),
    facebookUrl: env("NEXT_PUBLIC_FACEBOOK_URL", ""),
    instagramUrl: env("NEXT_PUBLIC_INSTAGRAM_URL", ""),
  },
  hero: {
    eyebrow: env("NEXT_PUBLIC_HERO_EYEBROW", "Curated for you"),
    title: env("NEXT_PUBLIC_HERO_TITLE", "Discover your next favorite."),
    description: env("NEXT_PUBLIC_HERO_DESCRIPTION", "Explore the latest additions to our store."),
    imageUrl: env("NEXT_PUBLIC_HERO_IMAGE_URL", "/images/hero-placeholder.svg"),
    ctaLabel: env("NEXT_PUBLIC_HERO_CTA_LABEL", "Shop now"),
    ctaHref: env("NEXT_PUBLIC_HERO_CTA_HREF", "/shop"),
  },
  footer: {
    description: env("NEXT_PUBLIC_FOOTER_DESCRIPTION", "A store built around what you love."),
    copyright: env("NEXT_PUBLIC_FOOTER_COPYRIGHT", "© {year} Shop Demo"),
  },
  shipping: {
    freeShippingThreshold: Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD ?? 1000000),
    defaultFee: Number(process.env.NEXT_PUBLIC_DEFAULT_SHIPPING_FEE ?? 30000),
    policyUrl: env("NEXT_PUBLIC_SHIPPING_POLICY_URL", "/shipping-policy"),
  },
  bankTransfer: {
    enabled: process.env.BANK_TRANSFER_ENABLED === "true",
    bankId: env("BANK_ID", ""),
    accountNumber: env("BANK_ACCOUNT_NUMBER", ""),
    accountName: env("BANK_ACCOUNT_NAME", ""),
  },
};

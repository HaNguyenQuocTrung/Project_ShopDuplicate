export const shopConfig = {
  shopSlug: process.env.NEXT_PUBLIC_SHOP_SLUG ?? "shop-demo",
  brand: {
    name: process.env.NEXT_PUBLIC_SHOP_NAME ?? "Shop Demo",
    slogan: process.env.NEXT_PUBLIC_SHOP_SLOGAN ?? "Find something you love.",
    logoUrl: process.env.NEXT_PUBLIC_SHOP_LOGO_URL ?? "/images/logo.svg",
    faviconUrl: process.env.NEXT_PUBLIC_SHOP_FAVICON_URL ?? "/icon.svg",
  },
  theme: {
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR ?? "#2563EB",
    accentColor: process.env.NEXT_PUBLIC_ACCENT_COLOR ?? "#F59E0B",
    defaultMode: process.env.NEXT_PUBLIC_THEME_MODE === "dark" ? "dark" : "light",
  },
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@example.com",
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "",
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS ?? "",
  },
  hero: {
    eyebrow: process.env.NEXT_PUBLIC_HERO_EYEBROW ?? "Curated for you",
    title: process.env.NEXT_PUBLIC_HERO_TITLE ?? "Discover your next favorite.",
    description: process.env.NEXT_PUBLIC_HERO_DESCRIPTION ?? "Explore the latest additions to our store.",
    imageUrl: process.env.NEXT_PUBLIC_HERO_IMAGE_URL ?? "/images/hero-placeholder.svg",
    ctaLabel: process.env.NEXT_PUBLIC_HERO_CTA_LABEL ?? "Shop now",
    ctaHref: process.env.NEXT_PUBLIC_HERO_CTA_HREF ?? "/shop",
  },
  footer: {
    description: process.env.NEXT_PUBLIC_FOOTER_DESCRIPTION ?? "A store built around what you love.",
    copyright: process.env.NEXT_PUBLIC_FOOTER_COPYRIGHT ?? "© {year} Shop Demo",
  },
  shipping: {
    freeShippingThreshold: Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD ?? 1000000),
    defaultFee: Number(process.env.NEXT_PUBLIC_DEFAULT_SHIPPING_FEE ?? 30000),
    policyUrl: process.env.NEXT_PUBLIC_SHIPPING_POLICY_URL ?? "/shipping-policy",
  },
  bankTransfer: {
    enabled: process.env.NEXT_PUBLIC_BANK_TRANSFER_ENABLED === "true",
  },
} as const;

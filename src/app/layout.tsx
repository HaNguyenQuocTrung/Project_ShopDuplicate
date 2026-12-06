import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { shopConfig } from "@/config/shop.config";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";
import { AuthSessionProvider } from "@/components/auth/session-provider";
import { getPublicStoreSettings } from "@/server/store-settings";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: shopConfig.shopName, template: `%s | ${shopConfig.shopName}` },
  description: shopConfig.tagline,
  icons: { icon: shopConfig.faviconUrl },
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const storeSettings = await getPublicStoreSettings();
  const themeStyle = {
    "--primary": shopConfig.theme.primaryColor,
    "--accent": shopConfig.theme.accentColor,
  } as CSSProperties;

  return (
    <html lang="vi" data-theme={shopConfig.theme.defaultMode}>
      <body style={themeStyle}>
        <AuthSessionProvider><div className="flex min-h-screen flex-col"><SiteHeader logoUrl={storeSettings.branding.logoUrl} /><main className="flex-1">{children}</main><SiteFooter /></div>
        <CartDrawer /></AuthSessionProvider>
      </body>
    </html>
  );
}

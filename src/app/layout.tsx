import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { shopConfig } from "@/config/shop.config";
import { CartDrawer } from "@/components/storefront/cart-drawer";
import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";
import { AuthSessionProvider } from "@/components/auth/session-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: shopConfig.brand.name, template: `%s | ${shopConfig.brand.name}` },
  description: shopConfig.brand.slogan,
  icons: { icon: shopConfig.brand.faviconUrl },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const themeStyle = {
    "--primary": shopConfig.theme.primaryColor,
    "--accent": shopConfig.theme.accentColor,
  } as CSSProperties;

  return (
    <html lang="vi" data-theme={shopConfig.theme.defaultMode}>
      <body style={themeStyle}>
        <AuthSessionProvider><div className="flex min-h-screen flex-col"><SiteHeader /><main className="flex-1">{children}</main><SiteFooter /></div>
        <CartDrawer /></AuthSessionProvider>
      </body>
    </html>
  );
}

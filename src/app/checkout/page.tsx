import { CheckoutForm } from "@/components/checkout/checkout-form";
import { shopConfig } from "@/config/shop.config";
import { getPublicStoreSettings } from "@/server/store-settings";
export const metadata = { title: `Checkout | ${shopConfig.shopName}` };
export default async function CheckoutPage() {
  const settings = await getPublicStoreSettings();
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">Checkout</p><h1 className="mt-2 text-3xl font-bold">{shopConfig.shopName} · Checkout</h1></div><CheckoutForm paymentOptions={settings.payment} shipping={settings.shipping} /></div>;
}

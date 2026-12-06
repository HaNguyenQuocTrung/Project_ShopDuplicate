import { CheckoutForm } from "@/components/checkout/checkout-form";
export const metadata = { title: "Thanh toán" };
export default function CheckoutPage() { return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">Checkout</p><h1 className="mt-2 text-3xl font-bold">Thanh toán đơn hàng</h1></div><CheckoutForm /></div>; }

import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import Link from "next/link";
export const metadata = { title: "Đăng nhập" };
export default function LoginPage(){return <div className="mx-auto max-w-md px-4 py-16"><div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7"><h1 className="text-2xl font-bold">Đăng nhập tài khoản</h1><p className="mt-2 text-sm text-[var(--muted)]">Đăng nhập để xem lịch sử đơn hàng của bạn.</p><div className="mt-7"><Suspense fallback={<p>Đang tải...</p>}><LoginForm /></Suspense></div><p className="mt-5 text-center text-sm text-[var(--muted)]">Chưa có tài khoản? <Link href="/register" className="font-semibold text-[var(--primary)]">Đăng ký</Link></p></div></div>;}

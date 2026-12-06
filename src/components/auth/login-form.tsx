"use client";
import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
export function LoginForm() {
  const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();const params=useSearchParams();
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError("");const result=await signIn("credentials",{email,password,redirect:false});setBusy(false);if(result?.error){setError("Email hoặc mật khẩu không chính xác.");return;}router.push(params.get("callbackUrl")??"/account/orders");router.refresh();}
  return <form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">Email<input type="email" required autoComplete="username" value={email} onChange={(e)=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-3" /></label><label className="block text-sm font-medium">Mật khẩu<input type="password" required autoComplete="current-password" value={password} onChange={(e)=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-3" /></label>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}<button disabled={busy} className="button-primary w-full">{busy?"Đang đăng nhập...":"Đăng nhập"}</button></form>;
}

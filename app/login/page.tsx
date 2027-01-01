"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const next = searchParams.get("next");
        const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
        window.location.assign(safeNext);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
        });
        if (error) throw error;
        setMessage(data.session
          ? "Account created. Opening your workspace…"
          : "Account created. Check your email to confirm your address, then sign in.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-slate-50">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <Link href="/" className="text-sm text-slate-500">← ClaimShield AI</Link>
        <h1 className="mt-6 text-2xl font-semibold text-slate-900">
          {mode === "login" ? "Sign in to ClaimShield" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">Access your private claim review workspace.</p>
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
          <button type="button" onClick={() => { setMode("login"); setMessage(""); }}
            className={`rounded-md px-3 py-2 text-sm ${mode === "login" ? "bg-white shadow-sm" : "text-slate-600"}`}>Sign in</button>
          <button type="button" onClick={() => { setMode("signup"); setMessage(""); }}
            className={`rounded-md px-3 py-2 text-sm ${mode === "signup" ? "bg-white shadow-sm" : "text-slate-600"}`}>Sign up</button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Email
            <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-500" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Password
            <input type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password} onChange={e => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-slate-500" />
          </label>
          <button disabled={busy} className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        {message && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
        <p className="mt-5 text-xs text-slate-500">Use an email address you can access. Account confirmation may be required.</p>
      </section>
    </main>
  );
}

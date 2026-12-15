"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Terminal } from "lucide-react";

const ACCOUNTS = [
  { label: "Platform Admin", email: "admin@relay.demo" },
  { label: "API Developer", email: "dev@relay.demo" },
  { label: "Read-only Auditor", email: "auditor@relay.demo" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@relay.demo");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid credentials.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Terminal className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold">Apigate</h1>
            <p className="text-xs text-zinc-400">API Management System</p>
          </div>
        </div>

        <h2 className="mt-6 text-xl font-semibold">Sign in</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Select a demo account below. Password: <code>Password123!</code>
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword("Password123!");
              }}
              className={`rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition cursor-pointer ${
                email === acc.email
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                  : "border-white/10 hover:bg-white/5 text-zinc-300"
              }`}
            >
              {acc.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

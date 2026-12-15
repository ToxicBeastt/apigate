"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Terminal,
} from "lucide-react";
import type { RelayUser } from "@/lib/types";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "API Keys", href: "/api-keys", icon: KeyRound },
  { label: "Request Logs", href: "/logs", icon: Activity },
  { label: "API Docs", href: "/docs", icon: BookOpen },
];

function ShellInner({
  children,
}: {
  children: (user: RelayUser) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<RelayUser | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        setUser(json.user);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-400">
        Loading Relay API Console...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col border-r border-white/10 bg-[var(--bg-card)]">
        <div className="flex h-14 items-center gap-2.5 border-b border-white/10 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none">Apigate</p>
            <p className="text-[10px] text-zinc-400">API Management</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                {user.role}
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-white/10 bg-[var(--bg-page)]/90 px-4 backdrop-blur sm:px-6">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            Single-Instance Demo Limiter
          </span>
          <a
            href="/api/health"
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-zinc-400 hover:text-emerald-300"
          >
            GET /api/health
          </a>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {children(user)}
        </main>
      </div>
    </div>
  );
}

export function AppShell({
  children,
}: {
  children: (user: RelayUser) => React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-zinc-400">
          Loading Relay API Console...
        </div>
      }
    >
      <ShellInner>{children}</ShellInner>
    </Suspense>
  );
}

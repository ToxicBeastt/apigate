"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { AppShell } from "@/components/shell";

interface UsageSummary {
  totalProjects: number;
  activeKeys: number;
  revokedKeys: number;
  totalRequests: number;
  successCount: number;
  rateLimitedCount: number;
  authErrorCount: number;
  avgDurationMs: number;
}

function DashboardContent() {
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [testKey, setTestKey] = useState("");
  const [testResult, setTestResult] = useState<{
    status: number;
    remaining: string | null;
    body: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  function loadUsage() {
    fetch("/api/v1/usage")
      .then((r) => r.json())
      .then(setUsage);
  }

  useEffect(() => {
    loadUsage();
  }, []);

  async function runPing() {
    setTesting(true);
    try {
      const res = await fetch("/api/v1/demo/ping", {
        headers: testKey.trim()
          ? { Authorization: `Bearer ${testKey.trim()}` }
          : {},
      });
      const text = await res.text();
      setTestResult({
        status: res.status,
        remaining: res.headers.get("X-RateLimit-Remaining"),
        body: text,
      });
      loadUsage();
    } finally {
      setTesting(false);
    }
  }

  if (!usage) {
    return <div className="card h-48 animate-pulse bg-white/5" />;
  }

  const cards = [
    { label: "Active API Keys", value: usage.activeKeys },
    { label: "Total Logged Requests", value: usage.totalRequests },
    { label: "Rate Limited (429)", value: usage.rateLimitedCount },
    { label: "Avg Latency", value: `${usage.avgDurationMs} ms` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">API Usage Overview</h1>
        <p className="text-sm text-zinc-400">
          Monitor API key activity, rate-limit hits, and test the protected gateway endpoint.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-xs text-zinc-400">{c.label}</p>
            <p className="mt-2 text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Live Endpoint Tester */}
      <section className="card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold">Live Protected Endpoint Tester</h2>
          <p className="text-xs text-zinc-400">
            Paste an API key created in <strong>API Keys</strong> and call{" "}
            <code className="text-emerald-300">GET /api/v1/demo/ping</code> to test authentication and rate limiting (429).
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            value={testKey}
            onChange={(e) => setTestKey(e.target.value)}
            placeholder="rly_live_..."
            className="flex-1 min-w-[240px] rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            disabled={testing}
            onClick={runPing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            {testing ? "Calling..." : "Send Request"}
          </button>
        </div>

        {testResult && (
          <div className="rounded-lg border border-white/10 bg-[var(--bg-subtle)] p-4 font-mono text-xs space-y-1.5">
            <div className="flex items-center gap-3">
              <span
                className={`rounded px-2 py-0.5 font-bold ${
                  testResult.status === 200
                    ? "bg-emerald-500/20 text-emerald-300"
                    : testResult.status === 429
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                HTTP {testResult.status}
              </span>
              {testResult.remaining !== null && (
                <span className="text-zinc-400">
                  X-RateLimit-Remaining: {testResult.remaining}
                </span>
              )}
            </div>
            <pre className="overflow-x-auto text-zinc-300 whitespace-pre-wrap">
              {testResult.body}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return <AppShell>{() => <DashboardContent />}</AppShell>;
}

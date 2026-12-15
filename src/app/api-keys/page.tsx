"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Ban, Copy, KeyRound, Plus } from "lucide-react";
import { AppShell } from "@/components/shell";
import type { ProjectRecord, PublicApiKey, RelayRole } from "@/lib/types";

function ApiKeysContent({ role }: { role: RelayRole }) {
  const canManage = role === "ADMIN" || role === "DEVELOPER";
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [keys, setKeys] = useState<PublicApiKey[]>([]);
  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [rateLimit, setRateLimit] = useState("5");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/projects").then((r) => r.json()),
      fetch("/api/v1/keys").then((r) => r.json()),
    ]).then(([pJson, kJson]) => {
      setProjects(pJson.items || []);
      setKeys(kJson.items || []);
      if (pJson.items?.[0] && !projectId) setProjectId(pJson.items[0].id);
    });
  }, [refreshKey, projectId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedSecret(null);
    const res = await fetch("/api/v1/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        name,
        scopes: ["demo:read"],
        rateLimitPerMin: Number(rateLimit),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Failed to create key.");
      return;
    }
    setCreatedSecret(json.plaintextSecret);
    setName("");
    setRefreshKey((k) => k + 1);
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/v1/keys/${id}/revoke`, { method: "POST" });
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
        <p className="text-sm text-zinc-400">
          Secrets are shown once on creation and stored only as SHA-256 hashes. Never commit API keys to public repos or frontend code.
        </p>
      </div>

      {createdSecret && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Copy your API key now — it will never be shown again!
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-lg bg-black/40 px-3 py-2 font-mono text-xs text-emerald-300">
              {createdSecret}
            </code>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(createdSecret)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium hover:bg-white/10 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
          </div>
        </div>
      )}

      {canManage && (
        <form onSubmit={handleCreate} className="card p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            Create New API Key
          </h2>
          {error && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Key name (e.g. Backend Worker)"
              className="rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="1000"
                value={rateLimit}
                onChange={(e) => setRateLimit(e.target.value)}
                title="Requests per minute"
                className="w-24 rounded-lg border border-white/10 bg-[var(--bg-subtle)] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Generate
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Name &amp; Project</th>
                <th className="px-4 py-3">Masked Key</th>
                <th className="px-4 py-3">Rate Limit</th>
                <th className="px-4 py-3">Status</th>
                {canManage && <th className="px-4 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {keys.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No API keys yet. Generate one above to test the protected endpoint.
                  </td>
                </tr>
              ) : (
                keys.map((k) => (
                  <tr key={k.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{k.name}</p>
                      <p className="text-xs text-zinc-400">{k.projectName}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                      {k.keyPrefix}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      {k.rateLimitPerMin} req/min
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          k.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {k.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        {k.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(k.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Revoke
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function ApiKeysPage() {
  return <AppShell>{(user) => <ApiKeysContent role={user.role} />}</AppShell>;
}

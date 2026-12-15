"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/shell";
import type { RequestLogRecord } from "@/lib/types";

function LogsContent() {
  const [logs, setLogs] = useState<RequestLogRecord[]>([]);

  useEffect(() => {
    fetch("/api/v1/logs")
      .then((r) => r.json())
      .then((j) => setLogs(j.items || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Request Logs</h1>
        <p className="text-sm text-zinc-400">
          Minimum sanitized metadata (retained up to 200 latest events). Authorization headers and API secrets are never logged.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Request ID</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Key Prefix</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 font-mono text-xs">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-zinc-400">{l.requestId}</td>
                  <td className="px-4 py-3 text-zinc-200">
                    {l.method} {l.route}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{l.apiKeyPrefix}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        l.statusCode < 300
                          ? "bg-emerald-500/20 text-emerald-300"
                          : l.statusCode === 429
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {l.statusCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{l.durationMs}ms</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function LogsPage() {
  return <AppShell>{() => <LogsContent />}</AppShell>;
}

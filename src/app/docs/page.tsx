"use client";

import { AppShell } from "@/components/shell";

export default function DocsPage() {
  return (
    <AppShell>
      {() => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                OpenAPI Documentation
              </h1>
              <p className="text-sm text-zinc-400">
                REST endpoints, authentication headers, and curl examples.
              </p>
            </div>
            <a
              href="/api/openapi"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 font-mono text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              View OpenAPI JSON
            </a>
          </div>

          <section className="card p-6 space-y-3">
            <h2 className="text-sm font-bold">
              Calling the Protected Demo Endpoint
            </h2>
            <p className="text-xs text-zinc-400">
              Pass your generated API key in the <code>Authorization</code> header:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-black/50 p-4 font-mono text-xs text-emerald-300">
{`curl -i http://localhost:3000/api/v1/demo/ping \\
  -H "Authorization: Bearer rly_live_YOUR_SECRET_KEY"`}
            </pre>
            <p className="text-xs text-zinc-400">
              Rate limiting uses a 60-second sliding window per API key. Exceeding the configured limit returns{" "}
              <code>HTTP 429 Too Many Requests</code> with <code>X-RateLimit-Limit</code>,{" "}
              <code>X-RateLimit-Remaining</code>, and <code>X-RateLimit-Reset</code> headers.
            </p>
          </section>

          <section className="card p-6 space-y-3">
            <h2 className="text-sm font-bold">Health Check</h2>
            <pre className="overflow-x-auto rounded-lg bg-black/50 p-4 font-mono text-xs text-zinc-200">
{`curl http://localhost:3000/api/health`}
            </pre>
          </section>
        </div>
      )}
    </AppShell>
  );
}

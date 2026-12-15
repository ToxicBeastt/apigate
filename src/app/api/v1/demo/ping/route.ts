import crypto from "crypto";
import { NextResponse } from "next/server";
import { rateLimiter } from "@/lib/rate-limiter";
import { appendRequestLog, verifyBearerApiKey } from "@/lib/store";

export async function GET(request: Request) {
  const start = Date.now();
  const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    appendRequestLog({
      projectId: "prj_core",
      apiKeyId: null,
      requestId,
      method: "GET",
      route: "/api/v1/demo/ping",
      statusCode: 401,
      durationMs: Math.max(1, Date.now() - start),
    });
    return NextResponse.json(
      { error: "Missing Authorization: Bearer <api_key> header.", requestId },
      { status: 401 }
    );
  }

  const verified = verifyBearerApiKey(token);
  if (!verified.ok) {
    appendRequestLog({
      projectId: "prj_core",
      apiKeyId: null,
      requestId,
      method: "GET",
      route: "/api/v1/demo/ping",
      statusCode: 401,
      durationMs: Math.max(1, Date.now() - start),
    });
    return NextResponse.json(
      { error: `API key ${verified.reason.toLowerCase()}.`, requestId },
      { status: 401 }
    );
  }

  const rl = rateLimiter.consume(verified.key.id, verified.key.rateLimitPerMin);
  const headers = {
    "X-Request-Id": requestId,
    "X-RateLimit-Limit": String(rl.limit),
    "X-RateLimit-Remaining": String(rl.remaining),
    "X-RateLimit-Reset": String(rl.resetAtEpochSeconds),
  };

  if (!rl.allowed) {
    appendRequestLog({
      projectId: verified.key.projectId,
      apiKeyId: verified.key.id,
      requestId,
      method: "GET",
      route: "/api/v1/demo/ping",
      statusCode: 429,
      durationMs: Math.max(1, Date.now() - start),
    });
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again shortly.", requestId },
      { status: 429, headers }
    );
  }

  const durationMs = Math.max(1, Date.now() - start);
  appendRequestLog({
    projectId: verified.key.projectId,
    apiKeyId: verified.key.id,
    requestId,
    method: "GET",
    route: "/api/v1/demo/ping",
    statusCode: 200,
    durationMs,
  });

  return NextResponse.json(
    {
      ok: true,
      message: "Pong from Relay protected demo endpoint",
      requestId,
      keyPrefix: verified.key.keyPrefix,
      scopes: verified.key.scopes,
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers }
  );
}

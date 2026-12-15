import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    openapi: "3.0.3",
    info: {
      title: "Relay API Console",
      version: "1.0.0",
      description:
        "Portfolio demo API management system with hashed API keys, per-key sliding-window rate limiting, and sanitized request logging.",
    },
    paths: {
      "/api/health": {
        get: { summary: "Service health check", responses: { "200": { description: "Healthy" } } },
      },
      "/api/v1/auth/login": {
        post: { summary: "Console user login", responses: { "200": { description: "Authenticated" }, "401": { description: "Invalid credentials" } } },
      },
      "/api/v1/projects": {
        get: { summary: "List workspaces/projects", responses: { "200": { description: "Project list" } } },
        post: { summary: "Create a workspace/project", responses: { "201": { description: "Created" } } },
      },
      "/api/v1/keys": {
        get: { summary: "List masked API keys", responses: { "200": { description: "Masked keys" } } },
        post: { summary: "Create API key (returns plaintext secret once)", responses: { "201": { description: "Created with one-time secret" } } },
      },
      "/api/v1/keys/{id}/revoke": {
        post: { summary: "Revoke an API key immediately", responses: { "200": { description: "Revoked" } } },
      },
      "/api/v1/demo/ping": {
        get: {
          summary: "Protected demo endpoint requiring Bearer API key",
          security: [{ BearerApiKey: [] }],
          responses: {
            "200": { description: "Pong with rate-limit headers" },
            "401": { description: "Missing, invalid, revoked, or expired key" },
            "429": { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/v1/logs": {
        get: { summary: "Query sanitized request logs", responses: { "200": { description: "Request logs" } } },
      },
      "/api/v1/usage": {
        get: { summary: "API usage summary", responses: { "200": { description: "Usage counters" } } },
      },
    },
    components: {
      securitySchemes: {
        BearerApiKey: {
          type: "http",
          scheme: "bearer",
          description: "Pass your API key as `Authorization: Bearer rly_live_...`",
        },
      },
    },
  });
}

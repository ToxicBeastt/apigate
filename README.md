# Relay API Console — API Management System (Portfolio Demo)

Backend-focused API management demo built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Zod**, and **Supabase PostgreSQL (`schema=relay`)**.

## Demo Accounts (Password: `Password123!`)

- **Platform Admin:** `admin@relay.demo`
- **API Developer:** `dev@relay.demo`
- **Read-only Auditor:** `auditor@relay.demo`

## Security & Architecture Highlights

- **One-Time API Key Secrets:** Secrets (`rly_live_...`) are shown once on creation and stored only as SHA-256 hashes verified with `crypto.timingSafeEqual`.
- **Rate Limiter Adapter:** Uses a 60-second sliding-window `InMemorySlidingWindowRateLimiter` for single-instance demo deployments (designed behind `RateLimiterAdapter` so production multi-instance deployments can swap in Redis). Returns `HTTP 429 Too Many Requests` with `X-RateLimit-*` headers.
- **Sanitized Request Logs:** Stores only metadata (`requestId`, `apiKeyId`, `method`, `route`, `statusCode`, `durationMs`, `createdAt`) — never logs `Authorization` headers or plaintext secrets.

## Quick `curl` Examples

```bash
# Health check
curl http://localhost:3000/api/health

# OpenAPI 3.0 specification
curl http://localhost:3000/api/openapi

# Call protected demo endpoint with an API key created in /api-keys
curl -i http://localhost:3000/api/v1/demo/ping \
  -H "Authorization: Bearer rly_live_YOUR_SECRET_KEY"
```

## Running Locally

```bash
npm install
npm test
npm run dev
```

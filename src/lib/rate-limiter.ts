export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtEpochSeconds: number;
}

export interface RateLimiterAdapter {
  consume(key: string, limitPerMinute: number): RateLimitResult;
  reset(key: string): void;
}

/**
 * In-memory sliding window rate limiter (60s window).
 * Suitable for single-instance local/demo deployments.
 * For multi-instance production, swap this adapter with a Redis-backed implementation.
 */
export class InMemorySlidingWindowRateLimiter implements RateLimiterAdapter {
  private readonly windowMs = 60_000;
  private readonly buckets = new Map<string, number[]>();

  consume(key: string, limitPerMinute: number): RateLimitResult {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > windowStart);

    if (recent.length >= limitPerMinute) {
      const oldest = recent[0] ?? now;
      this.buckets.set(key, recent);
      return {
        allowed: false,
        limit: limitPerMinute,
        remaining: 0,
        resetAtEpochSeconds: Math.ceil((oldest + this.windowMs) / 1000),
      };
    }

    recent.push(now);
    this.buckets.set(key, recent);
    const oldest = recent[0] ?? now;
    return {
      allowed: true,
      limit: limitPerMinute,
      remaining: Math.max(0, limitPerMinute - recent.length),
      resetAtEpochSeconds: Math.ceil((oldest + this.windowMs) / 1000),
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export const rateLimiter: RateLimiterAdapter =
  new InMemorySlidingWindowRateLimiter();

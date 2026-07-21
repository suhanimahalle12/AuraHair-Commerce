/**
 * Sliding-window rate limiter for auth and contact endpoints (CLAUDE.md §8).
 * In-memory and per-process: sufficient for a single-instance deployment.
 * Upgrade path (documented in DECISIONS.md): swap the Map for Redis/Upstash
 * behind this same function signature when scaling horizontally.
 */

type Window = { timestamps: number[] };

const buckets = new Map<string, Window>();

/** Prevent unbounded growth from one-off keys (e.g. rotating IPs). */
const MAX_BUCKETS = 10_000;

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (buckets.size > MAX_BUCKETS) buckets.clear();

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets.set(key, bucket);
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { ok: true, remaining: limit - bucket.timestamps.length, retryAfterSeconds: 0 };
}

/** Test hook — clears all rate-limit state. */
export function resetRateLimits(): void {
  buckets.clear();
}

/** Best-effort client IP for rate-limit keys (trusts the proxy chain's first hop). */
export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return headers.get("x-real-ip") ?? "unknown";
}

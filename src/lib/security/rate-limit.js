import "server-only";

// In-memory sliding-window limiter. Sufficient for a single long-running
// instance; on multi-instance serverless deployments, swap the Map for a
// shared store (e.g. Upstash Redis) behind the same checkRateLimit() signature.
const buckets = new Map();

const WINDOW_MS = 60_000;

setInterval(() => {
  const cutoff = Date.now() - WINDOW_MS;
  for (const [key, hits] of buckets) {
    const kept = hits.filter((t) => t > cutoff);
    if (kept.length === 0) buckets.delete(key);
    else buckets.set(key, kept);
  }
}, WINDOW_MS).unref?.();

/**
 * Returns { allowed, remaining, retryAfterMs } for `key` under a
 * `limit`-requests-per-`windowMs` sliding window.
 */
export function checkRateLimit(key, limit, windowMs = WINDOW_MS) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const hits = (buckets.get(key) || []).filter((t) => t > cutoff);

  if (hits.length >= limit) {
    const retryAfterMs = hits[0] + windowMs - now;
    return { allowed: false, remaining: 0, retryAfterMs };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { allowed: true, remaining: limit - hits.length, retryAfterMs: 0 };
}

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

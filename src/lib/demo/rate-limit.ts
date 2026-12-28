import { MAX_RATE_LIMIT_BUCKETS } from "@/lib/auth/rate-limit";

/** Rate limit en memoria por clave (IP). Suficiente para un solo proceso; no compartido entre instancias. */
export const DEMO_RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 } as const;

const hits = new Map<string, number[]>();

export function checkRateLimit(key: string, now = Date.now(), limit = DEMO_RATE_LIMIT) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < limit.windowMs);
  if (recent.length >= limit.max) {
    hits.set(key, recent);
    const retryAfterMs = limit.windowMs - (now - recent[0]);
    return { allowed: false as const, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }
  if (!hits.has(key) && hits.size >= MAX_RATE_LIMIT_BUCKETS) {
    for (const [k, list] of hits) {
      if (!list.some((t) => now - t < limit.windowMs)) hits.delete(k);
    }
    while (hits.size >= MAX_RATE_LIMIT_BUCKETS) {
      const oldest = hits.keys().next().value;
      if (oldest === undefined) break;
      hits.delete(oldest);
    }
  }
  recent.push(now);
  hits.set(key, recent);
  return { allowed: true as const, remaining: limit.max - recent.length };
}

export function resetRateLimit() {
  hits.clear();
}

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
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, list] of hits) if (!list.some((t) => now - t < limit.windowMs)) hits.delete(k);
  }
  return { allowed: true as const, remaining: limit.max - recent.length };
}

export function resetRateLimit() {
  hits.clear();
}

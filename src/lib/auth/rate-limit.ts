/**
 * Limitador de intentos en memoria (ventana fija con tope de memoria FIFO).
 * Suficiente para una sola instancia del servidor; con varias instancias conviene
 * moverlo a Redis o a la base de datos.
 */
type Bucket = { count: number; resetAt: number };

export const MAX_RATE_LIMIT_BUCKETS = 10_000;

export class RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxBuckets = MAX_RATE_LIMIT_BUCKETS,
  ) {}

  /** Registra un intento y devuelve si está permitido y cuántos segundos faltan para reintentar. */
  hit(key: string, now = Date.now()) {
    this.prune(now);
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (!bucket && this.buckets.size >= this.maxBuckets) {
        const oldest = this.buckets.keys().next().value;
        if (oldest !== undefined) this.buckets.delete(oldest);
      }
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    bucket.count += 1;
    if (bucket.count > this.limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  size() {
    return this.buckets.size;
  }

  reset(key: string) {
    this.buckets.delete(key);
  }

  clear() {
    this.buckets.clear();
  }

  private prune(now: number) {
    if (this.buckets.size < Math.min(5000, this.maxBuckets)) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
    while (this.buckets.size > this.maxBuckets) {
      const oldest = this.buckets.keys().next().value;
      if (oldest === undefined) break;
      this.buckets.delete(oldest);
    }
  }
}

export const LOGIN_MAX_ATTEMPTS = 8;
export const LOGIN_EMAIL_MAX_ATTEMPTS = 20;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export const loginLimiter = new RateLimiter(LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
export const loginEmailLimiter = new RateLimiter(LOGIN_EMAIL_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
export const passwordChangeLimiter = new RateLimiter(LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);

/**
 * Prioriza X-Real-IP (sobrescrita por Nginx con $remote_addr) y, si no está,
 * toma el último salto de X-Forwarded-For para impedir spoofing por cabecera.
 */
export function clientIp(request: Request) {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const parts = (request.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return parts.at(-1) || "desconocida";
}

export function loginKey(request: Request, email: string) {
  return `${clientIp(request)}|${email.trim().toLowerCase()}`;
}

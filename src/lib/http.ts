import { timingSafeEqual } from "node:crypto";
import { unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { ConfigError } from "@/lib/runtime";
import { ValidationError } from "@/lib/validation";

export class NotFoundError extends Error {
  status = 404 as const;
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  status = 409 as const;
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export function jsonError(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/**
 * Protección CSRF para peticiones mutadoras autenticadas por cookie.
 * Rechaza peticiones de otros orígenes o de subdominios hermanos (same-site pero cross-origin).
 */
export function verifySameOrigin(request?: Request): Response | null {
  if (!request || !MUTATING_METHODS.has(request.method.toUpperCase())) return null;
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) return null;
  if (request.headers.get("x-cron-secret")) return null;

  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site" || secFetchSite === "same-site") {
    return jsonError("Origen de la solicitud no permitido.", 403);
  }

  const origin = request.headers.get("origin")?.trim();
  if (!origin) return null;
  if (origin.startsWith("chrome-extension://")) {
    return jsonError("Use un token de extensión para solicitudes desde Chrome.", 403);
  }
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHost = (
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host")?.trim() ||
      new URL(request.url).host
    ).toLowerCase();
    if (!originHost || originHost !== expectedHost) {
      return jsonError("Origen de la solicitud no permitido.", 403);
    }
  } catch {
    return jsonError("Origen de la solicitud no válido.", 403);
  }
  return null;
}

/** Convierte errores conocidos en respuestas JSON en español. Los desconocidos son 500 sin detalles internos. */
export function errorResponse(error: unknown, fallback = "No se pudo completar la operación.") {
  // Los errores internos de Next (prerender, redirect, notFound…) no se tratan como fallos de la app.
  unstable_rethrow(error);
  if (error instanceof ValidationError || error instanceof NotFoundError || error instanceof ConflictError) {
    return jsonError(error.message, error.status);
  }
  if (error instanceof ConfigError) {
    console.error(`[LexIA] ${error.message}`);
    return jsonError("El servidor no está configurado correctamente. Contacte al administrador.", 503);
  }
  console.error("[LexIA] Error no controlado:", error);
  return jsonError(fallback, 500);
}

/** Comparación de secretos en tiempo constante (también si las longitudes difieren). */
export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) {
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

/**
 * Ejecuta una tarea después de responder (after() de Next). Fuera de una
 * petición (tests, scripts) la lanza sin esperar. Nunca propaga errores.
 */
export function runInBackground(label: string, task: () => Promise<unknown>) {
  const guarded = async () => {
    try {
      await task();
    } catch (error) {
      console.error(`[LexIA] Falló la tarea en segundo plano «${label}»:`, error);
    }
  };
  try {
    after(guarded);
  } catch {
    void guarded();
  }
}

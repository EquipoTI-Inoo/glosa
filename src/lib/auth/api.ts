import { configErrorResponse, getRequestSession, hashToken, toPublicSession } from "@/lib/auth/server";
import type { Session } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { verifySameOrigin } from "@/lib/http";

/** Mismo HMAC que las sesiones: en la base solo queda el hash del token. */
export function hashExtensionToken(token: string) {
  return hashToken(token);
}

export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!origin.startsWith("chrome-extension://")) return {};
  const allowedIds = (process.env.LEXIA_EXTENSION_IDS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (allowedIds.length && !allowedIds.some((id) => origin === `chrome-extension://${id}`)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    Vary: "Origin",
  };
}

export function corsPreflight(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export function withCors(request: Request, response: Response) {
  const headers = corsHeaders(request);
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

async function resolveApiSession(request: Request): Promise<Session | Response> {
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (bearer) {
    if (bearer.length > 256) {
      return Response.json({ error: "Token de extensión inválido o revocado." }, { status: 401 });
    }
    const found = await getStore().findExtensionTokenByHash(hashExtensionToken(bearer));
    const expired = Boolean(found?.expiresAt && new Date(found.expiresAt).getTime() <= Date.now());
    if (!found || found.revokedAt || expired) {
      return Response.json({ error: "Token de extensión inválido, expirado o revocado." }, { status: 401 });
    }
    const user = await getStore().findUserById(found.userId);
    if (!user || user.active === false || user.firmId !== found.firmId) {
      return Response.json({ error: "Usuario de la extensión no encontrado." }, { status: 401 });
    }
    await getStore().touchExtensionToken(found.id);
    return toPublicSession(user);
  }
  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;
  const session = await getRequestSession();
  if (!session) return Response.json({ error: "Debe iniciar sesión." }, { status: 401 });
  return session;
}

export async function requireApiAuth(request: Request): Promise<ApiAuth> {
  let resolved: Session | Response;
  try {
    resolved = await resolveApiSession(request);
  } catch (error) {
    return { session: null, error: withCors(request, configErrorResponse(error)) };
  }
  if (resolved instanceof Response) return { session: null, error: withCors(request, resolved) };
  return { session: resolved, error: null };
}

export type ApiAuth = { session: Session; error: null } | { session: null; error: Response };

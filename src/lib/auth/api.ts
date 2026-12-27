import { createHmac } from "node:crypto";
import { getRequestSession, toPublicSession } from "@/lib/auth/server";
import type { Session } from "@/lib/auth/session";
import { getStore } from "@/lib/db";

function authSecret() {
  return process.env.AUTH_SECRET?.trim() || "lexia-dev-auth-secret";
}

export function hashExtensionToken(token: string) {
  return createHmac("sha256", authSecret()).update(token).digest("hex");
}

export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!origin.startsWith("chrome-extension://")) return {};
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

export async function requireApiAuth(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (bearer) {
    const found = await getStore().findExtensionTokenByHash(hashExtensionToken(bearer));
    if (!found || found.revokedAt) {
      return {
        session: null,
        error: withCors(request, Response.json({ error: "Token de extensión inválido o revocado." }, { status: 401 })),
      };
    }
    await getStore().touchExtensionToken(found.id);
    const user = await getStore().findUserById(found.userId);
    if (!user) {
      return {
        session: null,
        error: withCors(request, Response.json({ error: "Usuario de la extensión no encontrado." }, { status: 401 })),
      };
    }
    return { session: toPublicSession(user), error: null };
  }

  const session = await getRequestSession();
  if (!session) {
    return {
      session: null,
      error: withCors(request, Response.json({ error: "Debe iniciar sesión." }, { status: 401 })),
    };
  }
  return { session, error: null };
}

export type ApiAuth = { session: Session; error: null } | { session: null; error: Response };

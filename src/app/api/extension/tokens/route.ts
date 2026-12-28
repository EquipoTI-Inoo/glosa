import { randomBytes } from "node:crypto";
import { corsPreflight, hashExtensionToken, requireApiAuth, withCors } from "@/lib/auth/api";
import { EXTENSION_TOKEN_DAYS, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { optionalText, readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

/** Lista los tokens del usuario actual (nunca el valor, solo metadatos). */
export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const tokens = await getStore().listExtensionTokens(auth.session.id);
    return Response.json({
      tokens: tokens.map((token) => ({
        id: token.id,
        label: token.label,
        lastUsedAt: token.lastUsedAt,
        revokedAt: token.revokedAt,
        expiresAt: token.expiresAt ?? null,
        createdAt: token.createdAt,
      })),
    });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los tokens.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request).catch(() => ({} as Record<string, unknown>));
    const raw = `lexia_${randomBytes(24).toString("hex")}`;
    const now = Date.now();
    const expiresAt = new Date(now + EXTENSION_TOKEN_DAYS * 86400000).toISOString();
    const token = await getStore().createExtensionToken({
      id: `tok-${randomBytes(6).toString("hex")}`,
      firmId: auth.session.firmId,
      userId: auth.session.id,
      label: optionalText(body.label, 80) || "Extensión Chrome",
      tokenHash: hashExtensionToken(raw),
      lastUsedAt: null,
      revokedAt: null,
      expiresAt,
      createdAt: new Date(now).toISOString(),
    });
    return Response.json(
      { token: raw, record: { id: token.id, label: token.label, expiresAt, createdAt: token.createdAt } },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo generar el token.");
  }
}

/** Revoca un token propio. Funciona con la sesión web o con el propio token Bearer. */
export async function DELETE(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return withCors(request, jsonError("Indique el token a revocar.", 400));
    const ok = await getStore().revokeExtensionToken(id, auth.session.id);
    if (!ok) return withCors(request, jsonError("Token no encontrado o ya revocado.", 404));
    return withCors(request, Response.json({ ok: true }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo revocar el token."));
  }
}

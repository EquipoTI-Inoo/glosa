import { randomBytes } from "node:crypto";
import { corsPreflight, hashExtensionToken, requireApiAuth, withCors } from "@/lib/auth/api";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { optionalText } from "@/lib/validation";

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
        createdAt: token.createdAt,
      })),
    });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los tokens.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const body = (await request.json().catch(() => ({}))) as { label?: unknown };
    const raw = `lexia_${randomBytes(24).toString("hex")}`;
    const token = await getStore().createExtensionToken({
      id: `tok-${randomBytes(6).toString("hex")}`,
      firmId: auth.session.firmId,
      userId: auth.session.id,
      label: optionalText(body.label, 80) || "Extensión Chrome",
      tokenHash: hashExtensionToken(raw),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    });
    return Response.json(
      { token: raw, record: { id: token.id, label: token.label, createdAt: token.createdAt } },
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

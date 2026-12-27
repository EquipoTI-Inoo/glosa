import { randomBytes } from "node:crypto";
import { hashExtensionToken, requireApiAuth } from "@/lib/auth/api";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { DEMO_FIRM_ID } from "@/lib/db/memory";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const tokens = await getStore().listExtensionTokens(auth.session.id ?? "");
  return Response.json({
    tokens: tokens.map((token) => ({
      id: token.id,
      label: token.label,
      lastUsedAt: token.lastUsedAt,
      revokedAt: token.revokedAt,
      createdAt: token.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const body = (await request.json().catch(() => ({}))) as { label?: string };
  const raw = `lexia_${randomBytes(24).toString("hex")}`;
  const token = await getStore().createExtensionToken({
    id: `tok-${randomBytes(6).toString("hex")}`,
    firmId: DEMO_FIRM_ID,
    userId: auth.session.id ?? "",
    label: body.label?.trim() || "Extensión Chrome",
    tokenHash: hashExtensionToken(raw),
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date().toISOString(),
  });
  return Response.json({ token: raw, record: { id: token.id, label: token.label, createdAt: token.createdAt } }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Indique el token a revocar." }, { status: 400 });
  const ok = await getStore().revokeExtensionToken(id, auth.session.id ?? "");
  if (!ok) return Response.json({ error: "Token no encontrado." }, { status: 404 });
  return Response.json({ ok: true });
}

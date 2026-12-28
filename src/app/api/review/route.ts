import { randomUUID } from "node:crypto";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canOperateAgents } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { reviewDocument } from "@/lib/review/remote";
import { readJson } from "@/lib/validation";

const REVIEW_FORBIDDEN = "Su perfil no puede usar el Revisor.";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) return forbidden(REVIEW_FORBIDDEN);
  try {
    const reviewId = new URL(request.url).searchParams.get("reviewId")?.trim() ?? "";
    if (!reviewId) return jsonError("Indique el identificador de la revisión.", 400);
    const findings = await getStore().listFindings(auth.session.firmId, reviewId);
    return Response.json({ reviewId, findings });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los hallazgos.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) return forbidden(REVIEW_FORBIDDEN);
  try {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim()) return jsonError("Pegue o cargue un contrato.", 400);
    const store = getStore();
    const firmId = auth.session.firmId;
    const caseId =
      typeof body.caseId === "string" && body.caseId && (await store.getCase(firmId, body.caseId)) ? body.caseId : null;
    const result = await reviewDocument(text);
    // Cada revisión tiene su propio id: dos revisiones distintas ya no se pisan.
    const reviewId = `rev-${randomUUID()}`;
    await store.saveFindings(firmId, reviewId, caseId, result.findings);
    return Response.json({ ...result, reviewId, caseId });
  } catch (error) {
    return errorResponse(error, "No se pudo revisar el contrato.");
  }
}

/** Guarda el estado (aplicado/descartado/abierto) y el texto editado de un hallazgo. */
export async function PATCH(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) return forbidden(REVIEW_FORBIDDEN);
  try {
    const body = await readJson(request);
    const reviewId = typeof body.reviewId === "string" ? body.reviewId : "";
    const findingId = typeof body.findingId === "string" ? body.findingId : "";
    if (!reviewId || !findingId) return jsonError("Indique la revisión y el hallazgo.", 400);
    const status = body.status;
    if (status !== undefined && status !== "abierto" && status !== "aplicado" && status !== "descartado") {
      return jsonError("El estado del hallazgo no es válido. Valores permitidos: abierto, aplicado, descartado.", 400);
    }
    const proposed = typeof body.proposed === "string" ? body.proposed.slice(0, 20000) : undefined;
    const ok = await getStore().updateFinding(auth.session.firmId, reviewId, findingId, { status, proposed });
    if (!ok) return jsonError("Hallazgo no encontrado.", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el hallazgo.");
  }
}

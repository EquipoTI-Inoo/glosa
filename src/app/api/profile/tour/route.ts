import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { applyTourAction, normalizeTourState, parseTourAction } from "@/lib/tour/tours";
import { readJson } from "@/lib/validation";

const NO_STORE = { "Cache-Control": "no-store" };

/** Recorridos guiados vistos por el propio usuario. */
export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const state = normalizeTourState(await getStore().getUserTourState(auth.session.id));
    return Response.json({ state }, { headers: NO_STORE });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar el estado del recorrido.");
  }
}

/**
 * Marca un recorrido como completado o saltado: { tour, status }.
 * Reinicia: { reset: "welcome" | "modules" | "all" }.
 */
export async function PATCH(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const action = parseTourAction(body);
    if ("error" in action) return jsonError(action.error, 400);
    const store = getStore();
    const current = normalizeTourState(await store.getUserTourState(auth.session.id));
    const next = applyTourAction(current, action);
    await store.setUserTourState(auth.session.id, next);
    return Response.json({ state: next }, { headers: NO_STORE });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el estado del recorrido.");
  }
}

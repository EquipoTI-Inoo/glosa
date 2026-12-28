import { requireSession } from "@/lib/auth/server";
import { normalizeMatter } from "@/lib/cases/display";
import { parseCaseInput } from "@/lib/cases/input";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function GET(_request: Request, ctx: RouteContext<"/api/cases/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const matter = await store.getCase(auth.session.firmId, id);
    if (!matter) return jsonError("Caso no encontrado.", 404);
    const [documents, notes] = await Promise.all([
      store.listDocuments(auth.session.firmId, id),
      store.listNotes(auth.session.firmId, id),
    ]);
    return Response.json({ case: matter, documents, notes });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar el caso.");
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/cases/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const firmId = auth.session.firmId;
    const store = getStore();
    const current = await store.getCase(firmId, id);
    if (!current) return jsonError("Caso no encontrado.", 404);
    const input = parseCaseInput(await readJson(request));
    if (input.clientId && !(await store.getClient(firmId, input.clientId))) {
      return jsonError("El cliente indicado no existe en este estudio.", 400);
    }
    const matter = normalizeMatter({ ...current, ...input, id: current.id, updatedAt: undefined });
    const saved = await store.upsertCase(firmId, matter);
    return Response.json({ case: saved });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el caso.");
  }
}

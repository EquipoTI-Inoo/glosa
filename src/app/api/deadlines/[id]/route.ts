import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { isoDateField, optionalText, readJson } from "@/lib/validation";

export async function PATCH(request: Request, ctx: RouteContext<"/api/deadlines/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const firmId = auth.session.firmId;
    const store = getStore();
    const existing = (await store.listDeadlines(firmId)).find((item) => item.id === id);
    if (!existing) return jsonError("Plazo no encontrado.", 404);

    const body = await readJson(request);
    const nextCaseId =
      typeof body.caseId === "string" && body.caseId
        ? body.caseId
        : typeof body.matterId === "string" && body.matterId
          ? body.matterId
          : existing.caseId;
    if (nextCaseId !== existing.caseId) {
      const targetCase = await store.getCase(firmId, nextCaseId);
      if (!targetCase) return jsonError("Caso no encontrado.", 404);
    }

    const title = "title" in body ? (optionalText(body.title, 300) ?? "") : existing.title;
    if (!title) return jsonError("El título del plazo no puede quedar vacío.", 400);

    const dueDate = "dueDate" in body ? isoDateField(body.dueDate, "La fecha del plazo") : existing.dueDate;
    const kind = "kind" in body ? (optionalText(body.kind, 60) || existing.kind) : existing.kind;
    const materia = "materia" in body ? (optionalText(body.materia, 200) ?? "") : existing.materia;
    const source = "source" in body ? (optionalText(body.source, 200) || existing.source) : existing.source;
    const done = "done" in body ? Boolean(body.done) : existing.done;

    const deadline = await store.upsertDeadline(firmId, {
      id: existing.id,
      caseId: nextCaseId,
      title,
      dueDate,
      kind,
      materia,
      source,
      done,
    });
    return Response.json({ deadline });
  } catch (error) {
    return errorResponse(error, "No se pudo actualizar el plazo.");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/deadlines/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const deleted = await getStore().deleteDeadline(auth.session.firmId, id);
    if (!deleted) return jsonError("Plazo no encontrado.", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "No se pudo eliminar el plazo.");
  }
}

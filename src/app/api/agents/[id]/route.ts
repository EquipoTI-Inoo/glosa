import { findVisibleAgent, patchAgent, sourceRecords } from "@/lib/agents/access";
import { parseAgentInput, studioProblem } from "@/lib/agents/input";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function GET(_request: Request, ctx: RouteContext<"/api/agents/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const agent = await findVisibleAgent(store, auth.session, id);
    if (!agent) return jsonError("Agente no encontrado.", 404);
    const sources = await store.listAgentSources(auth.session.firmId, agent.id);
    return Response.json({ agent, sources });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar el agente.");
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/agents/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede configurar agentes.");
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await findVisibleAgent(store, auth.session, id);
    if (!current) return jsonError("Agente no encontrado.", 404);
    const body = await readJson(request);
    const input = parseAgentInput(body);
    if (input.name === "") return jsonError("El nombre del agente no puede quedar vacío.", 400);
    const now = new Date().toISOString();
    const next = patchAgent(current, input, auth.session, now);
    if (body.studio === true) {
      const problem = studioProblem(next);
      if (problem) return jsonError(problem, 400);
    }
    const saved = await store.upsertAgent(next);
    const sources = input.sources
      ? await store.replaceAgentSources(
          saved.firmId,
          saved.id,
          sourceRecords(saved.firmId, saved.id, input.sources, await store.listAgentSources(saved.firmId, saved.id), now),
        )
      : await store.listAgentSources(saved.firmId, saved.id);
    return Response.json({ agent: saved, sources });
  } catch (error) {
    return errorResponse(error, "No se pudo actualizar el agente.");
  }
}

/** Archiva el agente: deja de listarse y de ejecutarse, pero conserva runs, propuestas y fuentes. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/agents/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede archivar agentes.");
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await findVisibleAgent(store, auth.session, id);
    if (!current) return jsonError("Agente no encontrado.", 404);
    const archivedAt = new Date().toISOString();
    const archived = await store.archiveAgent(auth.session.firmId, current.id, archivedAt);
    if (!archived) return jsonError("Agente no encontrado.", 404);
    return Response.json({ archived: true, id: current.id, archivedAt });
  } catch (error) {
    return errorResponse(error, "No se pudo archivar el agente.");
  }
}

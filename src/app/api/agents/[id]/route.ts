import { parseAgentInput } from "@/lib/agents/input";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function PATCH(request: Request, ctx: RouteContext<"/api/agents/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede configurar agentes.");
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await store.getAgent(auth.session.firmId, id);
    if (!current) return jsonError("Agente no encontrado.", 404);
    const input = parseAgentInput(await readJson(request));
    if (input.name === "") return jsonError("El nombre del agente no puede quedar vacío.", 400);
    const saved = await store.upsertAgent({
      ...current,
      ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
      id: current.id,
      firmId: current.firmId,
      slug: current.slug,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    });
    return Response.json({ agent: saved });
  } catch (error) {
    return errorResponse(error, "No se pudo actualizar el agente.");
  }
}

import { runAgent } from "@/lib/agents";
import { findVisibleAgent } from "@/lib/agents/access";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canOperateAgents } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";

export async function POST(request: Request, ctx: RouteContext<"/api/agents/[id]/run">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) {
    return forbidden("Su perfil no puede ejecutar agentes.");
  }
  const { id } = await ctx.params;
  try {
    // Archivados y agentes personales de otra persona: 404, como si no existieran.
    if (!(await findVisibleAgent(getStore(), auth.session, id))) return jsonError("Agente no encontrado.", 404);
    const result = await runAgent(auth.session.firmId, id, {
      triggerType: "manual",
      triggerPayload: { by: auth.session.email },
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error, "No se pudo ejecutar el agente.");
  }
}

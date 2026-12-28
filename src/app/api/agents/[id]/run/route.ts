import { runAgent } from "@/lib/agents";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canOperateAgents } from "@/lib/auth/session";
import { errorResponse } from "@/lib/http";

export async function POST(_request: Request, ctx: RouteContext<"/api/agents/[id]/run">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) {
    return forbidden("Su perfil no puede ejecutar agentes.");
  }
  const { id } = await ctx.params;
  try {
    const result = await runAgent(auth.session.firmId, id, {
      triggerType: "manual",
      triggerPayload: { by: auth.session.email },
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error, "No se pudo ejecutar el agente.");
  }
}

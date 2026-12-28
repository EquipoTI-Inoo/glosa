import { decideProposal } from "@/lib/agents";
import { canSeeProposal } from "@/lib/agents/access";
import { getStore } from "@/lib/db";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canOperateAgents } from "@/lib/auth/session";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function POST(request: Request, ctx: RouteContext<"/api/agents/proposals/[id]/decide">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) {
    return forbidden("Su perfil no puede aprobar ni rechazar propuestas de los agentes.");
  }
  const { id } = await ctx.params;
  try {
    // Las propuestas de un agente personal o nacidas de reuniones privadas heredan su control de acceso.
    const store = getStore();
    const existing = await store.getAgentProposal(auth.session.firmId, id);
    const owner = existing ? await store.getAgent(auth.session.firmId, existing.agentId) : null;
    if (existing && !canSeeProposal(existing, owner, auth.session)) {
      return jsonError("Propuesta no encontrada.", 404);
    }
    const body = await readJson(request);
    if (body.decision !== "approve" && body.decision !== "reject") {
      return jsonError("Indique si aprueba o rechaza la propuesta.", 400);
    }
    const payload =
      body.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
        ? (body.payload as Record<string, unknown>)
        : undefined;
    const proposal = await decideProposal({
      firmId: auth.session.firmId,
      id,
      decision: body.decision,
      reviewerId: auth.session.id,
      edits: {
        title: typeof body.title === "string" ? body.title : undefined,
        description: typeof body.description === "string" ? body.description : undefined,
        payload,
      },
    });
    if (proposal.status === "failed") {
      const reason = typeof proposal.payload.error === "string" ? proposal.payload.error : "La acción no pudo aplicarse.";
      return Response.json({ error: `La propuesta quedó como fallida: ${reason}`, proposal }, { status: 422 });
    }
    return Response.json({ proposal });
  } catch (error) {
    return errorResponse(error, "No se pudo revisar la propuesta.");
  }
}

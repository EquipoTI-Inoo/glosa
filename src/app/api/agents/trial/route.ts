import { findVisibleAgent } from "@/lib/agents/access";
import { parseAgentInput } from "@/lib/agents/input";
import { previewAgent, trialAgent, trialLimiter } from "@/lib/agents/trial";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { canUseProvider } from "@/lib/llm/config";
import { limaToday } from "@/lib/time";
import { readJson } from "@/lib/validation";

/**
 * Ensayo de un borrador de agente, sin guardarlo.
 * - mode "preview": «Ver qué encontraría». Consulta datos reales del estudio, sin IA.
 * - mode "trial":   «Ensayar su trabajo». Ronda de solo lectura con Claude (o reglas locales en modo demo).
 * Nunca crea propuestas, no registra runs ni consume el límite diario del agente.
 */
export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede probar agentes en el estudio.");
  }
  try {
    const body = await readJson(request);
    const mode = body.mode;
    if (mode !== "preview" && mode !== "trial") {
      return jsonError("Indique el modo del ensayo: «preview» o «trial».", 400);
    }
    const raw = body.agent && typeof body.agent === "object" && !Array.isArray(body.agent) ? body.agent : {};
    const draft = parseAgentInput(raw as Record<string, unknown>);
    const store = getStore();
    const today = limaToday();

    // Si el borrador edita un agente guardado, se parte de él (y de sus fuentes) y se aplican los cambios.
    const agentId = typeof body.agentId === "string" && body.agentId ? body.agentId : null;
    const saved = agentId ? await findVisibleAgent(store, auth.session, agentId) : null;
    if (agentId && !saved) return jsonError("Agente no encontrado.", 404);

    const allowedTools = draft.allowedTools ?? saved?.allowedTools ?? [];
    if (mode === "preview") {
      return Response.json(await previewAgent({ store, firmId: auth.session.firmId, agent: { allowedTools }, today }));
    }

    if (canUseProvider("anthropic")) {
      const limit = trialLimiter.hit(`${auth.session.firmId}|${auth.session.id}`);
      if (!limit.allowed) {
        return jsonError(
          `Hiciste muchos ensayos seguidos. Vuelve a intentarlo en ${Math.ceil(limit.retryAfterSeconds / 60)} min.`,
          429,
          { "Retry-After": String(limit.retryAfterSeconds) },
        );
      }
    }
    const sources =
      draft.sources ?? (saved ? await store.listAgentSources(auth.session.firmId, saved.id) : []);
    const result = await trialAgent({
      store,
      firmId: auth.session.firmId,
      today,
      sources,
      agent: {
        slug: saved?.slug ?? "",
        name: draft.name ?? saved?.name ?? "",
        role: draft.role ?? saved?.role ?? "",
        mission: draft.mission ?? saved?.mission ?? "",
        instructions: draft.instructions ?? saved?.instructions ?? "",
        allowedTools,
        autonomy: draft.autonomy ?? saved?.autonomy ?? "propose",
        modelTier: draft.modelTier ?? saved?.modelTier ?? "sonnet",
        tone: draft.tone ?? saved?.tone ?? "formal",
        rules: draft.rules ?? saved?.rules ?? [],
        prompt: draft.prompt ?? saved?.prompt ?? "",
      },
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error, "No se pudo ensayar el agente.");
  }
}

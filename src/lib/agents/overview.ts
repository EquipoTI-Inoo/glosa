import { canSeeAgent } from "@/lib/agents/access";
import { modelFor } from "@/lib/agents/engine";
import type { AgentRecord } from "@/lib/agents/types";
import type { Session } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { resolveLlmProvider } from "@/lib/llm/config";

export type AiInfo = { available: boolean; models: Record<string, string> | null };
export type AgentsPayload = { agents: AgentRecord[]; ai: AiInfo };

/**
 * Agentes que la sesión puede ver (solo de su estudio y sin los personales de
 * otros) y la disponibilidad de la IA. Lo usan GET /api/agents y la página
 * /equipo-ia, que los trae en el servidor para no esperar a la API.
 */
export async function visibleAgents(session: Session): Promise<AgentsPayload> {
  const agents = (await getStore().listAgents(session.firmId)).filter((agent) => canSeeAgent(agent, session));
  const available = resolveLlmProvider() !== "mock";
  return {
    agents,
    ai: {
      available,
      models: available ? { haiku: modelFor("haiku").model, sonnet: modelFor("sonnet").model, opus: modelFor("opus").model } : null,
    },
  };
}

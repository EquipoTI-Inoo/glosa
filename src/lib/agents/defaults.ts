import type { AgentModelTier, AgentRecord } from "@/lib/agents/types";
import definitions from "@/lib/agents/default-agents.json";
import { lookFor } from "@/lib/agents/studio";

export const DEMO_AGENT_FIRM_ID = "firm-vargas";
const NOW = "2026-12-27T00:00:00.000Z";

type Definition = (typeof definitions)[number];

/**
 * Id estable de un agente por defecto. En el estudio demo se mantienen los ids
 * históricos (`agt-plazos`); en otros estudios se añade el id del estudio para
 * que no choquen entre sí.
 */
export function defaultAgentId(firmId: string, key: string) {
  return firmId === DEMO_AGENT_FIRM_ID ? `agt-${key}` : `agt-${key}-${firmId}`;
}

function toRecord(firmId: string, def: Definition, now: string): AgentRecord {
  return {
    id: defaultAgentId(firmId, def.key),
    firmId,
    slug: def.slug,
    name: def.name,
    role: def.role,
    mission: def.mission,
    instructions: def.instructions,
    allowedTools: [...def.allowedTools],
    triggers: [...def.triggers],
    autonomy: "propose",
    runDaily: def.runDaily,
    dailyLimit: def.dailyLimit,
    modelTier: def.modelTier as AgentModelTier,
    enabled: true,
    look: lookFor(def.slug),
    tone: "formal",
    rules: [],
    prompt: "",
    ownerId: null,
    teamId: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function defaultAgentsForFirm(firmId: string, now = new Date().toISOString()): AgentRecord[] {
  return definitions.map((def) => toRecord(firmId, def, now));
}

export const defaultAgents: AgentRecord[] = defaultAgentsForFirm(DEMO_AGENT_FIRM_ID, NOW);

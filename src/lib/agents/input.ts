import type { AgentRecord } from "@/lib/agents/types";
import {
  AGENT_AUTONOMY_VALUES,
  AGENT_MODEL_TIER_VALUES,
  ValidationError,
  enumField,
  optionalText,
  stringArray,
} from "@/lib/validation";

/** Campos editables de un agente. id, firmId, slug y fechas los decide el servidor. */
export type AgentInput = Partial<
  Pick<
    AgentRecord,
    | "name"
    | "role"
    | "mission"
    | "instructions"
    | "allowedTools"
    | "triggers"
    | "autonomy"
    | "runDaily"
    | "dailyLimit"
    | "modelTier"
    | "enabled"
  >
>;

export function parseAgentInput(body: Record<string, unknown> | null | undefined): AgentInput {
  const raw = body ?? {};
  const input: AgentInput = {};
  if ("name" in raw) input.name = optionalText(raw.name, 120);
  if ("role" in raw) input.role = optionalText(raw.role, 200);
  if ("mission" in raw) input.mission = optionalText(raw.mission, 4000);
  if ("instructions" in raw) input.instructions = optionalText(raw.instructions, 8000);
  if ("allowedTools" in raw) input.allowedTools = stringArray(raw.allowedTools, 50);
  if ("triggers" in raw) input.triggers = stringArray(raw.triggers, 50);
  if ("autonomy" in raw) input.autonomy = enumField(raw.autonomy, AGENT_AUTONOMY_VALUES, "La autonomía", "propose");
  if ("modelTier" in raw) input.modelTier = enumField(raw.modelTier, AGENT_MODEL_TIER_VALUES, "El modelo", "sonnet");
  if ("runDaily" in raw) {
    if (typeof raw.runDaily !== "boolean") throw new ValidationError("«Ronda diaria» debe ser verdadero o falso.");
    input.runDaily = raw.runDaily;
  }
  if ("enabled" in raw) {
    if (typeof raw.enabled !== "boolean") throw new ValidationError("«Activo» debe ser verdadero o falso.");
    input.enabled = raw.enabled;
  }
  if ("dailyLimit" in raw) {
    const value = Number(raw.dailyLimit);
    if (!Number.isInteger(value) || value < 0 || value > 200) {
      throw new ValidationError("El límite diario debe ser un número entero entre 0 y 200.");
    }
    input.dailyLimit = value;
  }
  return input;
}

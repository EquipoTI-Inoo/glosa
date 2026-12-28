import type { AgentLook, AgentRecord, AgentRule, AgentSourceKind, AgentTone } from "@/lib/agents/types";
import { KNOWN_TOOLS, KNOWN_TRIGGERS, STUDIO_LIMITS, TONE_KEYS, clampLook } from "@/lib/agents/studio";
import {
  AGENT_AUTONOMY_VALUES,
  AGENT_MODEL_TIER_VALUES,
  ValidationError,
  enumField,
  optionalText,
  stringArray,
} from "@/lib/validation";

/** Una fuente tal como llega del estudio. `id` solo se conserva si ya era de este agente. */
export type AgentSourceInput = { id: string | null; kind: AgentSourceKind; title: string; content: string };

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
    | "look"
    | "tone"
    | "rules"
    | "prompt"
  >
> & {
  /** «Quién ve su trabajo»: todo el estudio o solo quien lo crea (owner_id). */
  visibility?: "estudio" | "personal";
  /** Si viene, reemplaza todas las fuentes del agente. */
  sources?: AgentSourceInput[];
};

function parseTools(value: unknown): string[] | undefined {
  const tools = stringArray(value, 50);
  if (!tools) return undefined;
  const unknown = tools.filter((tool) => !KNOWN_TOOLS.includes(tool));
  if (unknown.length) throw new ValidationError(`Función desconocida para un agente: ${unknown.join(", ")}.`);
  return [...new Set(tools)];
}

function parseTriggers(value: unknown): string[] | undefined {
  const triggers = stringArray(value, 20);
  if (!triggers) return undefined;
  const unknown = triggers.filter((trigger) => !KNOWN_TRIGGERS.includes(trigger));
  if (unknown.length) throw new ValidationError(`Disparador desconocido: ${unknown.join(", ")}.`);
  return [...new Set(triggers)];
}

function parseLook(value: unknown): AgentLook {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError("La cara del agente debe indicar color, forma y mirada.");
  }
  return clampLook(value);
}

function parseTone(value: unknown): AgentTone {
  if (value === null || value === "") return "";
  if (typeof value === "string" && (TONE_KEYS as string[]).includes(value)) return value as AgentTone;
  throw new ValidationError("El tono debe ser cercano, formal, directo o didáctico.");
}

function parseRules(value: unknown): AgentRule[] {
  if (!Array.isArray(value)) throw new ValidationError("Las reglas deben enviarse como una lista.");
  const rules: AgentRule[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") throw new ValidationError("Cada regla debe tener tipo y texto.");
    const { kind, text } = raw as { kind?: unknown; text?: unknown };
    if (kind !== "must" && kind !== "never") throw new ValidationError("Cada regla debe ser «Siempre» o «Nunca».");
    if (typeof text !== "string") throw new ValidationError("Cada regla debe tener texto.");
    const clean = text.trim();
    if (!clean) continue;
    if (clean.length > STUDIO_LIMITS.ruleText) {
      throw new ValidationError(`Cada regla admite hasta ${STUDIO_LIMITS.ruleText} caracteres.`);
    }
    rules.push({ kind, text: clean });
  }
  if (rules.length > STUDIO_LIMITS.rules) {
    throw new ValidationError(`Un agente admite hasta ${STUDIO_LIMITS.rules} reglas.`);
  }
  return rules;
}

function parseSources(value: unknown): AgentSourceInput[] {
  if (!Array.isArray(value)) throw new ValidationError("Las fuentes deben enviarse como una lista.");
  if (value.length > STUDIO_LIMITS.sources) {
    throw new ValidationError(`Un agente admite hasta ${STUDIO_LIMITS.sources} documentos y políticas.`);
  }
  return value.map((raw) => {
    if (!raw || typeof raw !== "object") throw new ValidationError("Cada fuente debe tener título y texto.");
    const source = raw as { id?: unknown; kind?: unknown; title?: unknown; content?: unknown; body?: unknown };
    const kind = source.kind === "policy" ? "policy" : source.kind === "document" ? "document" : null;
    if (!kind) throw new ValidationError("Cada fuente debe ser un documento o una política.");
    const title = typeof source.title === "string" ? source.title.trim() : "";
    const rawContent = typeof source.content === "string" ? source.content : typeof source.body === "string" ? source.body : "";
    const content = rawContent.trim();
    if (!title) throw new ValidationError("Cada documento o política necesita un título.");
    if (!content) throw new ValidationError(`«${title.slice(0, 60)}» no tiene texto.`);
    if (title.length > STUDIO_LIMITS.sourceTitle) {
      throw new ValidationError(`El título de una fuente admite hasta ${STUDIO_LIMITS.sourceTitle} caracteres.`);
    }
    if (content.length > STUDIO_LIMITS.sourceContent) {
      throw new ValidationError(`«${title.slice(0, 60)}» supera los ${STUDIO_LIMITS.sourceContent.toLocaleString("es-PE")} caracteres.`);
    }
    return { id: typeof source.id === "string" && source.id ? source.id : null, kind, title, content };
  });
}

export function parseAgentInput(body: Record<string, unknown> | null | undefined): AgentInput {
  const raw = body ?? {};
  const input: AgentInput = {};
  if ("name" in raw) input.name = optionalText(raw.name, STUDIO_LIMITS.name);
  if ("role" in raw) input.role = optionalText(raw.role, STUDIO_LIMITS.role);
  if ("mission" in raw) input.mission = optionalText(raw.mission, STUDIO_LIMITS.mission);
  if ("instructions" in raw) input.instructions = optionalText(raw.instructions, STUDIO_LIMITS.instructions);
  if ("allowedTools" in raw) input.allowedTools = parseTools(raw.allowedTools);
  if ("triggers" in raw) input.triggers = parseTriggers(raw.triggers);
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
  if ("look" in raw) input.look = parseLook(raw.look);
  if ("tone" in raw) input.tone = parseTone(raw.tone);
  if ("rules" in raw) input.rules = parseRules(raw.rules);
  if ("prompt" in raw) {
    if (raw.prompt !== null && typeof raw.prompt !== "string") {
      throw new ValidationError("Las instrucciones manuales deben ser texto.");
    }
    const prompt = typeof raw.prompt === "string" ? raw.prompt.trim() : "";
    if (prompt.length > STUDIO_LIMITS.prompt) {
      throw new ValidationError(`Las instrucciones admiten hasta ${STUDIO_LIMITS.prompt.toLocaleString("es-PE")} caracteres.`);
    }
    input.prompt = prompt;
  }
  if ("visibility" in raw) {
    if (raw.visibility !== "estudio" && raw.visibility !== "personal") {
      throw new ValidationError("«Quién ve su trabajo» debe ser todo el estudio o solo tú.");
    }
    input.visibility = raw.visibility;
  }
  if ("sources" in raw) input.sources = parseSources(raw.sources);
  return input;
}

/**
 * Validación del estudio al guardar (equivale a `missing` de AgenteEditar.tsx):
 * devuelve el primer problema o null. Se aplica solo a quien guarda desde el
 * constructor (`studio: true`), así la API conserva la compatibilidad con PATCH parciales.
 */
export function studioProblem(agent: Pick<AgentRecord, "name" | "mission" | "allowedTools" | "autonomy" | "dailyLimit">) {
  if (!agent.name.trim()) return "Falta el nombre del agente.";
  if (!agent.mission.trim()) return "Falta la misión del agente.";
  if (!agent.allowedTools.some((tool) => tool.startsWith("list_"))) {
    return "Conecta al menos un módulo para que el agente tenga qué mirar.";
  }
  if (agent.autonomy !== "observe" && !agent.allowedTools.some((tool) => !tool.startsWith("list_"))) {
    return "Elige al menos una acción o cambia la autonomía a «Observa y avisa».";
  }
  if (agent.dailyLimit < 1 || agent.dailyLimit > STUDIO_LIMITS.dailyLimitMax) {
    return `El máximo de veces al día va de 1 a ${STUDIO_LIMITS.dailyLimitMax}.`;
  }
  return null;
}

/**
 * Catálogo del estudio de agentes (constructor de 7 pasos portado de Nortia ERP,
 * resources/js/pages/AgenteEditar.tsx y app/Modules/Ai/Custom.php).
 *
 * Módulo sin dependencias de servidor: lo usan la interfaz (AgentStudio, EquipoIaView),
 * la validación (input.ts) y el motor (engine.ts, trial.ts), así todos hablan de las
 * mismas funciones, tonos, niveles y disparadores.
 */

import definitions from "@/lib/agents/default-agents.json";
import type {
  AgentActionType,
  AgentAutonomy,
  AgentLook,
  AgentModelTier,
  AgentRecord,
  AgentRule,
  AgentTone,
} from "@/lib/agents/types";

// ---------- Límites (los mismos en la interfaz y en el servidor) ----------

export const STUDIO_LIMITS = {
  name: 120,
  role: 200,
  mission: 4000,
  instructions: 8000,
  prompt: 12000,
  rules: 30,
  ruleText: 300,
  sources: 20,
  sourceTitle: 120,
  sourceContent: 60000,
  /** Caracteres de fuentes que caben en cada pedido al modelo (Persona::ROOM). */
  knowledgeRoom: 12000,
  dailyLimitMax: 50,
} as const;

// ---------- Tonos ----------

export type ToneKey = Exclude<AgentTone, "">;

export const TONES: Record<ToneKey, { label: string; prompt: string; example: string }> = {
  cercano: {
    label: "Cercano",
    prompt: "Habla de tú, con calidez y frases cortas.",
    example: "Hola, Lucía. El jueves vence la contestación del caso Rímac; te dejé la lista de anexos para revisarla juntas.",
  },
  formal: {
    label: "Formal",
    prompt: "Trata de usted, con cortesía y lenguaje jurídico preciso, sin familiaridad.",
    example: "Estimada doctora Paredes: le informamos que el plazo para contestar la demanda vence el 30 de diciembre.",
  },
  directo: {
    label: "Directo",
    prompt: "Va al dato y a la acción, sin introducciones.",
    example: "Contestación de demanda, Exp. 01234-2026: vence el 30/12. Faltan el poder y dos anexos.",
  },
  didactico: {
    label: "Didáctico",
    prompt: "Explica el porqué en palabras simples, como a alguien que recién aprende.",
    example: "El plazo vence el 30/12 porque son 10 días hábiles desde la notificación; sábados, domingos y feriados no cuentan.",
  },
};

export const TONE_KEYS = Object.keys(TONES) as ToneKey[];

// ---------- Reglas sugeridas ----------

export const RULE_SUGGESTIONS: AgentRule[] = [
  { kind: "must", text: "Cita el número de expediente y la fecha exacta en cada aviso." },
  { kind: "must", text: "Cuenta los plazos procesales en días hábiles y dilo expresamente." },
  { kind: "must", text: "Avisa al abogado responsable si algo vence en menos de 3 días." },
  { kind: "never", text: "Envíes comunicaciones al cliente sin aprobación del abogado." },
  { kind: "never", text: "Inventes normas, casaciones ni números de expediente." },
  { kind: "never", text: "Compartas información de un cliente con otro." },
];

// ---------- Autonomía ----------

export const LEVELS: Record<AgentAutonomy, { title: string; about: string }> = {
  observe: { title: "Observa y avisa", about: "Revisa y cuenta lo que encontró. No propone ni cambia nada." },
  propose: {
    title: "Propone y espera",
    about: "Prepara cada acción y la deja en Propuestas hasta que un abogado decide.",
  },
  execute: {
    title: "Hace lo que no es delicado",
    about: "Deja notas y marca riesgos por su cuenta. Lo delicado igual espera tu aprobación.",
  },
};

// ---------- Capacidad (modelo) ----------

/**
 * El motor elige modelo por agente (engine.ts → modelFor): Rápida usa Claude Haiku;
 * Equilibrada y Máxima usan Claude Opus 5.6. Máxima le da el doble de max_tokens para
 * que el thinking adaptativo razone casos difíciles sin cortar la respuesta.
 */
export const TIERS: Record<AgentModelTier, { label: string; about: string }> = {
  haiku: { label: "Rápida", about: "Claude Haiku: rondas simples, más rápida y económica." },
  sonnet: { label: "Equilibrada", about: "Claude Opus 5.6 con razonamiento estándar." },
  opus: { label: "Máxima", about: "Claude Opus 5.6 con el doble de espacio para razonar casos difíciles." },
};

// ---------- Disparadores ----------

export const DAILY_TRIGGER = "daily_round";

/** Eventos que LexIA emite y que pueden despertar a un agente además de la ronda diaria. */
export const EVENT_TRIGGERS: Record<string, string> = {
  "deadline.upcoming": "Un plazo entra en los próximos 14 días (se revisa en la ronda diaria)",
  "document.uploaded": "Se sube un documento a un caso",
  "meeting.pending_minutes": "Una reunión queda pendiente de minuta",
  "case.created": "Se crea un caso nuevo",
};

export const KNOWN_TRIGGERS = [DAILY_TRIGGER, ...Object.keys(EVENT_TRIGGERS)];

export const DAILY_ROUND_HOUR = "Cada mañana (ronda diaria del estudio)";

// ---------- Módulos y funciones ----------

export type StudioModule = "plazos" | "casos" | "documentos" | "clientes" | "reuniones";

export const MODULES: Record<StudioModule, { label: string; about: string }> = {
  plazos: { label: "Plazos", about: "Vencimientos procesales y contractuales del radar." },
  casos: { label: "Casos", about: "Expedientes, estado, abogado y última actualización." },
  documentos: { label: "Documentos", about: "Archivos subidos a los casos." },
  clientes: { label: "Clientes", about: "Fichas de clientes y sus casos vinculados." },
  reuniones: { label: "Reuniones", about: "Reuniones en borrador y pendientes de minuta." },
};

export type ReadTool = "list_deadlines" | "list_cases" | "list_documents" | "list_clients" | "list_meetings";

/** «Qué mira»: consultas de solo lectura sobre los datos del estudio. */
export const READ_TOOLS: Record<ReadTool, { title: string; module: StudioModule }> = {
  list_deadlines: { title: "Plazos pendientes del estudio", module: "plazos" },
  list_cases: { title: "Casos y expedientes", module: "casos" },
  list_documents: { title: "Documentos subidos a los casos", module: "documentos" },
  list_clients: { title: "Clientes y sus casos", module: "clientes" },
  list_meetings: { title: "Reuniones pendientes de minuta", module: "reuniones" },
};

/**
 * «Qué puede hacer»: los action_type reales de agent_proposals. Lo `sensitive`
 * siempre espera aprobación, aunque el agente tenga autonomía «Hace lo que no es delicado».
 */
export const ACTION_TOOLS: Record<AgentActionType, { title: string; module: StudioModule; sensitive: boolean }> = {
  case_note: { title: "Dejar una nota interna en el caso", module: "casos", sensitive: false },
  flag_risk: { title: "Marcar un riesgo en un caso", module: "casos", sensitive: false },
  create_deadline: { title: "Crear un plazo en el radar", module: "plazos", sensitive: true },
  generate_minutes: { title: "Preparar la minuta y su plazo de cierre", module: "reuniones", sensitive: true },
  follow_up_client: { title: "Preparar un seguimiento o reporte al cliente", module: "clientes", sensitive: true },
};

export const READ_TOOL_IDS = Object.keys(READ_TOOLS) as ReadTool[];
export const ACTION_TOOL_IDS = Object.keys(ACTION_TOOLS) as AgentActionType[];
export const KNOWN_TOOLS: string[] = [...READ_TOOL_IDS, ...ACTION_TOOL_IDS];

export function isReadTool(tool: string): tool is ReadTool {
  return tool in READ_TOOLS;
}

export function isActionTool(tool: string): tool is AgentActionType {
  return tool in ACTION_TOOLS;
}

export function readsOf(tools: string[]): ReadTool[] {
  return tools.filter(isReadTool);
}

export function actionsOf(tools: string[]): AgentActionType[] {
  return tools.filter(isActionTool);
}

/** La acción se aplica sola (sin propuesta pendiente) con esta autonomía. */
export function appliesAlone(autonomy: AgentAutonomy, action: AgentActionType) {
  return autonomy === "execute" && !ACTION_TOOLS[action].sensitive;
}

// ---------- Caras ----------

export const LOOK_SIZES = { colors: 10, shapes: 8, eyes: 6 } as const;

/** Caras fijas de los 5 agentes de LexIA (mismas que la migración 005). */
const OWN_LOOKS: Record<string, AgentLook> = {
  "vigilante-plazos": { color: 0, shape: 6, eyes: 1 },
  "monitor-casos": { color: 4, shape: 1, eyes: 0 },
  "analista-documental": { color: 5, shape: 5, eyes: 3 },
  "secretario-minutas": { color: 2, shape: 2, eyes: 2 },
  "coordinador-clientes": { color: 3, shape: 0, eyes: 5 },
};

/** La cara elegida o, si nadie eligió, una fija que sale de su slug (lookOf de Nortia). */
export function lookFor(key: string): AgentLook {
  if (OWN_LOOKS[key]) return { ...OWN_LOOKS[key] };
  const n = [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { color: n % LOOK_SIZES.colors, shape: (n >> 4) % LOOK_SIZES.shapes, eyes: (n >> 8) % LOOK_SIZES.eyes };
}

export function clampLook(raw: unknown, fallbackKey = ""): AgentLook {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return lookFor(fallbackKey);
  const value = raw as Record<string, unknown>;
  const fallback = lookFor(fallbackKey);
  const n = (key: "color" | "shape" | "eyes", size: number) => {
    const num = Number(value[key]);
    return Number.isInteger(num) ? Math.max(0, Math.min(size - 1, num)) : fallback[key];
  };
  return { color: n("color", LOOK_SIZES.colors), shape: n("shape", LOOK_SIZES.shapes), eyes: n("eyes", LOOK_SIZES.eyes) };
}

// ---------- Normalización (columnas NULL de agentes anteriores a 005) ----------

/** Completa los campos del estudio con valores sensatos si vienen vacíos o con otro formato. */
export function normalizeAgent(raw: Omit<AgentRecord, "look" | "tone" | "rules" | "prompt" | "ownerId" | "teamId" | "archivedAt"> &
  Partial<Pick<AgentRecord, "look" | "tone" | "rules" | "prompt" | "ownerId" | "teamId" | "archivedAt">> & {
    look?: unknown;
    tone?: unknown;
    rules?: unknown;
  }): AgentRecord {
  const tone = typeof raw.tone === "string" ? raw.tone : null;
  return {
    ...raw,
    look: clampLook(raw.look, raw.slug),
    // Los agentes previos al estudio no tenían tono: trato formal, propio de un estudio jurídico.
    tone: tone === null ? "formal" : TONE_KEYS.includes(tone as ToneKey) ? (tone as ToneKey) : "",
    rules: Array.isArray(raw.rules)
      ? (raw.rules as unknown[])
          .filter(
            (rule): rule is AgentRule =>
              Boolean(rule) &&
              typeof rule === "object" &&
              ((rule as AgentRule).kind === "must" || (rule as AgentRule).kind === "never") &&
              typeof (rule as AgentRule).text === "string",
          )
          .map((rule) => ({ kind: rule.kind, text: rule.text }))
      : [],
    prompt: typeof raw.prompt === "string" ? raw.prompt : "",
    ownerId: raw.ownerId ?? null,
    teamId: raw.teamId ?? null,
    archivedAt: raw.archivedAt ?? null,
  };
}

// ---------- Galería de ideas ----------

export type StudioIdea = {
  key: string;
  name: string;
  role: string;
  audience: string;
  mission: string;
  instructions: string;
  allowedTools: string[];
  triggers: string[];
  runDaily: boolean;
  dailyLimit: number;
  modelTier: AgentModelTier;
  tone: AgentTone;
  rules: AgentRule[];
  look: AgentLook;
};

const AUDIENCE: Record<string, string> = {
  plazos: "Litigio y control de vencimientos",
  estancados: "Seguimiento de expedientes",
  documental: "Revisión de archivos",
  minutas: "Cierre de reuniones",
  clientes: "Relación con clientes",
};

const IDEA_RULES: Record<string, AgentRule[]> = {
  plazos: [
    { kind: "must", text: "Cuenta los plazos procesales en días hábiles y dilo expresamente." },
    { kind: "never", text: "Des por cumplido un plazo que no figure como hecho en el radar." },
  ],
  estancados: [{ kind: "must", text: "Nombra al abogado responsable del caso en cada aviso." }],
  documental: [{ kind: "never", text: "Afirmes el contenido de un documento que no hayas podido leer." }],
  minutas: [{ kind: "must", text: "Indica responsable y fecha para cada acuerdo de la reunión." }],
  clientes: [{ kind: "never", text: "Envíes comunicaciones al cliente sin aprobación del abogado." }],
};

/** Ideas basadas en los 5 agentes de LexIA. «Empezar de cero» es la idea vacía (blankIdea). */
export const IDEAS: StudioIdea[] = definitions.map((def) => ({
  key: def.key,
  name: def.name,
  role: def.role,
  audience: AUDIENCE[def.key] ?? def.role,
  mission: def.mission,
  instructions: def.instructions,
  allowedTools: [...def.allowedTools],
  triggers: [...def.triggers],
  runDaily: def.runDaily,
  dailyLimit: def.dailyLimit,
  modelTier: def.modelTier as AgentModelTier,
  tone: "formal",
  rules: IDEA_RULES[def.key] ?? [],
  look: lookFor(def.slug),
}));

export function blankIdea(seed = "nuevo"): StudioIdea {
  return {
    key: "",
    name: "",
    role: "",
    audience: "",
    mission: "",
    instructions: "",
    allowedTools: [],
    triggers: [DAILY_TRIGGER],
    runDaily: true,
    dailyLimit: 5,
    modelTier: "sonnet",
    tone: "formal",
    rules: [],
    look: lookFor(seed),
  };
}

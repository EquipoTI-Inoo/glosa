import { randomBytes } from "node:crypto";
import { getStore } from "@/lib/db";
import type { CaseDeadlineRecord, DataStore } from "@/lib/db/types";
import { ConflictError, NotFoundError } from "@/lib/http";
import {
  LONG_MAX_TOKENS,
  MIN_MAX_TOKENS,
  anthropicModel,
  callAnthropicMessages,
  estimateCostUsd,
  haikuModel,
  sonnetModel,
  type LlmUsage,
} from "@/lib/llm/anthropic";
import { canUseProvider, describeError, openaiModel, resolveLlmProvider } from "@/lib/llm/config";
import { callOpenAIChatWithUsage } from "@/lib/llm/openai";
import { addDays, daysBetween, limaToday } from "@/lib/time";
import { AGENT_ACTION_VALUES, isIsoDate, isOneOf } from "@/lib/validation";
import type { CaseDocument, Client, Matter } from "@/lib/types";
import type { MeetingRecord } from "@/lib/meetings/types";
import { buildAgentSystemPrompt } from "@/lib/agents/persona";
import {
  ACTION_TOOLS,
  READ_TOOLS,
  TIERS,
  actionsOf,
  appliesAlone,
  readsOf,
  type ReadTool,
} from "@/lib/agents/studio";
import {
  MAX_AGENT_DEPTH,
  type AgentActionType,
  type AgentEvent,
  type AgentModelTier,
  type AgentProposalRecord,
  type AgentRecord,
  type AgentRunRecord,
  type AgentSourceRecord,
  type AgentTraceStep,
  type AgentTriggerType,
} from "@/lib/agents/types";

/** Reloj inyectable: por defecto la fecha actual en America/Lima. */
export type AgentClock = { today?: string };

function resolveToday(clock?: AgentClock) {
  return clock?.today && isIsoDate(clock.today) ? clock.today : limaToday();
}

export type DraftProposal = {
  caseId: string | null;
  clientId: string | null;
  title: string;
  description: string;
  actionType: AgentActionType;
  payload: Record<string, unknown>;
};

function uid(prefix: string) {
  return `${prefix}-${randomBytes(6).toString("hex")}`;
}

// ---------- Contexto: solo lo que el agente «mira» ----------

/** Días sin movimiento a partir de los cuales un caso se considera estancado. */
export const IDLE_CASE_DAYS = 7;
/** Ventana del Vigilante de Plazos y del disparador deadline.upcoming. */
export const UPCOMING_DEADLINE_DAYS = 14;
/** Tope de filas por consulta que se envían al modelo. */
const CONTEXT_ROWS = 150;

export type AgentContext = {
  reads: ReadTool[];
  /** Casos y clientes se cargan siempre para validar ids de las propuestas. */
  cases: Matter[];
  clients: Client[];
  deadlines: CaseDeadlineRecord[];
  documents: CaseDocument[];
  meetings: MeetingRecord[];
};

export async function gatherAgentContext(
  store: DataStore,
  firmId: string,
  tools: string[],
  extraReads: ReadTool[] = [],
): Promise<AgentContext> {
  const reads = [...new Set([...readsOf(tools), ...extraReads])];
  const has = (tool: ReadTool) => reads.includes(tool);
  const [cases, clients, deadlines, documents, meetings] = await Promise.all([
    store.listCases(firmId),
    store.listClients(firmId),
    has("list_deadlines") ? store.listDeadlines(firmId) : Promise.resolve([]),
    has("list_documents") ? store.listDocuments(firmId) : Promise.resolve([]),
    // Reuniones de todo el estudio: el agente trabaja para el estudio, no para una persona.
    has("list_meetings") ? store.listMeetings({ firmId, userId: "", privileged: true }) : Promise.resolve([]),
  ]);
  return { reads, cases, clients, deadlines, documents, meetings };
}

/** Lo que encontraría cada consulta hoy: total y lo relevante para su misión. */
export function contextFindings(context: AgentContext, today: string) {
  return {
    list_deadlines: context.deadlines.filter((item) => {
      if (item.done) return false;
      const remaining = daysBetween(today, item.dueDate);
      return remaining >= 0 && remaining <= UPCOMING_DEADLINE_DAYS;
    }),
    list_cases: context.cases.filter(
      (item) => item.status !== "cerrado" && daysBetween(item.updatedAt, today) >= IDLE_CASE_DAYS,
    ),
    list_documents: context.documents,
    list_clients: context.clients.filter((client) => context.cases.some((matter) => matter.clientId === client.id)),
    list_meetings: context.meetings.filter((item) => item.status === "draft"),
  } satisfies Record<ReadTool, unknown[]>;
}

/** Pasos «Consultó» de la traza, uno por consulta permitida. */
function readSteps(context: AgentContext, today: string): AgentTraceStep[] {
  const found = contextFindings(context, today);
  const totals: Record<ReadTool, number> = {
    list_deadlines: context.deadlines.filter((item) => !item.done).length,
    list_cases: context.cases.filter((item) => item.status !== "cerrado").length,
    list_documents: context.documents.length,
    list_clients: context.clients.length,
    list_meetings: context.meetings.length,
  };
  const relevant: Record<ReadTool, (n: number) => string> = {
    list_deadlines: (n) => `${n} vence${n === 1 ? "" : "n"} en ${UPCOMING_DEADLINE_DAYS} días`,
    list_cases: (n) => `${n} sin movimiento hace ${IDLE_CASE_DAYS}+ días`,
    list_documents: (n) => `${n} archivo${n === 1 ? "" : "s"}`,
    list_clients: (n) => `${n} con casos vinculados`,
    list_meetings: (n) => `${n} pendiente${n === 1 ? "" : "s"} de minuta`,
  };
  return context.reads.map((tool) => ({
    state: "leido" as const,
    do: READ_TOOLS[tool].title,
    area: READ_TOOLS[tool].module,
    with: `${totals[tool]} en total · ${relevant[tool](found[tool].length)}`,
  }));
}

// ---------- Motor determinista (sin IA) ----------

/** Qué sabe hacer el motor local. Los 5 agentes de LexIA tienen la suya; los nuevos la deducen de sus funciones. */
type Skill = "plazos" | "estancados" | "documental" | "minutas" | "clientes";

const LEGACY_SKILLS: Record<string, Skill[]> = {
  "vigilante-plazos": ["plazos"],
  "monitor-casos": ["estancados"],
  "analista-documental": ["documental"],
  "secretario-minutas": ["minutas"],
  "coordinador-clientes": ["clientes"],
};

function skillsFor(agent: Pick<AgentRecord, "slug" | "allowedTools">): Skill[] {
  const legacy = LEGACY_SKILLS[agent.slug];
  if (legacy) return legacy;
  const tools = new Set(agent.allowedTools);
  const skills: Skill[] = [];
  if (tools.has("list_deadlines") && tools.has("create_deadline")) skills.push("plazos");
  if (tools.has("list_documents") && (tools.has("flag_risk") || tools.has("case_note"))) skills.push("documental");
  if (tools.has("list_meetings") && tools.has("generate_minutes")) skills.push("minutas");
  if (tools.has("list_clients") && tools.has("follow_up_client")) skills.push("clientes");
  if (tools.has("list_cases") && tools.has("case_note")) skills.push("estancados");
  return skills;
}

function deterministicDrafts(
  agent: Pick<AgentRecord, "slug" | "name" | "allowedTools">,
  context: AgentContext,
  today: string,
  event?: AgentEvent,
): DraftProposal[] {
  const { cases, clients } = context;
  const found = contextFindings(context, today);
  const drafts: DraftProposal[] = [];
  const skills = skillsFor(agent);

  if (skills.includes("plazos")) {
    for (const deadline of found.list_deadlines) {
      const remaining = daysBetween(today, deadline.dueDate);
      const matter = cases.find((item) => item.id === deadline.caseId);
      drafts.push({
        caseId: deadline.caseId,
        clientId: matter?.clientId ?? null,
        title: `Recordatorio: ${deadline.title}`,
        description: `El plazo vence el ${deadline.dueDate} (${remaining} día${remaining === 1 ? "" : "s"}). Propongo un impulso interno y un recordatorio en el radar.`,
        actionType: "create_deadline",
        payload: {
          title: `Seguimiento: ${deadline.title}`,
          dueDate: remaining <= 1 ? today : addDays(today, 1),
          kind: deadline.kind,
          materia: deadline.materia,
          source: `${agent.name} · ${deadline.source}`,
        },
      });
    }
  }

  if (skills.includes("estancados")) {
    for (const matter of found.list_cases) {
      const idle = daysBetween(matter.updatedAt, today);
      drafts.push({
        caseId: matter.id,
        clientId: matter.clientId,
        title: `Caso sin movimiento: ${matter.tag || matter.title}`,
        description: `El caso no se actualiza desde ${matter.updatedAt} (${idle} días). Propongo una nota de seguimiento para ${matter.lawyer || "el abogado responsable"}.`,
        actionType: "case_note",
        payload: {
          body: `Seguimiento interno: el caso ${matter.tag || matter.title} lleva ${idle} días sin movimiento. Conviene revisar plazos y escritos pendientes.`,
        },
      });
    }
  }

  if (skills.includes("documental")) {
    const uploadedId = typeof event?.payload?.documentId === "string" ? event.payload.documentId : null;
    const uploaded = uploadedId ? found.list_documents.find((item) => item.id === uploadedId) : found.list_documents[0];
    const caseId = (typeof event?.payload?.caseId === "string" ? event.payload.caseId : uploaded?.caseId) ?? null;
    const matter = cases.find((item) => item.id === caseId);
    if (uploaded || event?.type === "document.uploaded") {
      const action: AgentActionType = agent.allowedTools.includes("flag_risk") ? "flag_risk" : "case_note";
      drafts.push({
        caseId,
        clientId: matter?.clientId ?? null,
        title: `Revisar archivo ${uploaded?.originalName ?? event?.payload?.originalName ?? "subido"}`,
        description: "El archivo quedó en el caso. Propongo una alerta de revisión humana antes de usarlo en un escrito.",
        actionType: action,
        payload: {
          body: `Alerta documental: revisar ${uploaded?.originalName ?? "el archivo subido"} y contrastarlo con el expediente antes de circularlo.`,
        },
      });
    }
  }

  if (skills.includes("minutas")) {
    // Solo reuniones reales pendientes del estudio. Sin reuniones pendientes no hay propuestas.
    for (const meeting of found.list_meetings.filter((item) => item.caseId)) {
      const matter = cases.find((item) => item.id === meeting.caseId);
      const text = meeting.summary || meeting.transcript;
      drafts.push({
        caseId: meeting.caseId,
        clientId: matter?.clientId ?? null,
        title: `Minuta pendiente: ${meeting.title}`,
        description: "Hay una reunión con acuerdos y plazos aún no cerrados. Propongo minuta y un plazo de seguimiento.",
        actionType: "generate_minutes",
        payload: {
          body: `Minuta propuesta · ${meeting.title}\n${text.slice(0, 600)}`,
          dueDate: addDays(today, 2),
          deadlineTitle: `Cerrar minuta: ${meeting.title}`,
          meetingId: meeting.id,
          meetingCreatedBy: meeting.createdBy,
        },
      });
    }
  }

  if (skills.includes("clientes")) {
    const createdCaseId = typeof event?.payload?.caseId === "string" ? event.payload.caseId : null;
    const scopedClients = createdCaseId
      ? clients.filter((client) => cases.some((matter) => matter.id === createdCaseId && matter.clientId === client.id))
      : clients;
    for (const client of scopedClients) {
      const linked = cases.filter((matter) => matter.clientId === client.id);
      if (!linked.length) continue;
      drafts.push({
        caseId: linked[0]?.id ?? null,
        clientId: client.id,
        title: `Reporte interno: ${client.name}`,
        description: `Borrador consolidado de ${linked.length} caso${linked.length === 1 ? "" : "s"}. No se envía nada fuera del estudio.`,
        actionType: "follow_up_client",
        payload: {
          body: [
            `Reporte interno para ${client.name}`,
            ...linked.map(
              (matter: Matter) =>
                `- ${matter.tag || matter.title} · ${matter.representedParty} · ${matter.status} · ${matter.code}`,
            ),
          ].join("\n"),
        },
      });
    }
  }

  return drafts;
}

// ---------- Motor con Claude ----------

/**
 * Capacidad → modelo. Rápida = Haiku; Equilibrada = Sonnet (o ANTHROPIC_MODEL si no se separó);
 * Máxima = Opus 5.6 (ANTHROPIC_MODEL). Si el proveedor activo es OpenAI, usa OPENAI_MODEL.
 */
export function modelFor(tier: AgentModelTier) {
  const maxTokens = tier === "opus" ? LONG_MAX_TOKENS : MIN_MAX_TOKENS;
  if (resolveLlmProvider() === "openai" && !canUseProvider("anthropic")) {
    return { model: openaiModel(), maxTokens };
  }
  if (tier === "haiku") return { model: haikuModel(), maxTokens: MIN_MAX_TOKENS };
  if (tier === "sonnet") return { model: sonnetModel(), maxTokens: MIN_MAX_TOKENS };
  return { model: anthropicModel(), maxTokens: LONG_MAX_TOKENS };
}

type RemoteDrafts = {
  drafts: unknown[];
  summary: string;
  usage: LlmUsage | null;
  model: string;
  provider: "anthropic" | "openai";
};

/** Datos que se envían al modelo: solo las consultas que el agente tiene permitidas. */
function contextPayload(context: AgentContext) {
  const has = (tool: ReadTool) => context.reads.includes(tool);
  const slim = <T,>(rows: T[]) => rows.slice(0, CONTEXT_ROWS);
  return {
    // Los casos van siempre, resumidos: las propuestas deben citar un caseId válido.
    cases: slim(
      context.cases.map((item) =>
        has("list_cases")
          ? item
          : { id: item.id, code: item.code, tag: item.tag, title: item.title, clientId: item.clientId, status: item.status },
      ),
    ),
    ...(has("list_clients") ? { clients: slim(context.clients) } : {}),
    ...(has("list_deadlines") ? { deadlines: slim(context.deadlines) } : {}),
    ...(has("list_documents")
      ? {
          documents: slim(
            context.documents.map((item) => ({ id: item.id, caseId: item.caseId, name: item.originalName, createdAt: item.createdAt })),
          ),
        }
      : {}),
    ...(has("list_meetings")
      ? {
          meetings: slim(
            context.meetings.map((item) => ({
              id: item.id,
              caseId: item.caseId,
              title: item.title,
              status: item.status,
              summary: item.summary.slice(0, 1500),
              agreements: item.agreements,
            })),
          ),
        }
      : {}),
  };
}

export type AgentDraftSpec = Pick<
  AgentRecord,
  | "name"
  | "role"
  | "mission"
  | "instructions"
  | "allowedTools"
  | "autonomy"
  | "modelTier"
  | "tone"
  | "rules"
  | "prompt"
>;

function parseRemoteDraftsText(text: string): { drafts: unknown[]; summary: string } | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const parsed = JSON.parse(text.slice(start, end + 1)) as { proposals?: unknown; summary?: unknown };
  if (!Array.isArray(parsed.proposals)) return null;
  return {
    drafts: parsed.proposals,
    summary: typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 2000) : "",
  };
}

async function remoteDrafts(input: {
  agent: AgentDraftSpec;
  firmName: string;
  sources: Pick<AgentSourceRecord, "kind" | "title" | "content">[];
  context: AgentContext;
  today: string;
  event?: AgentEvent;
  trial?: boolean;
  logId: string;
}): Promise<RemoteDrafts | null> {
  const preferred = resolveLlmProvider();
  if (preferred === "mock") return null;

  const actions = actionsOf(input.agent.allowedTools);
  const system = buildAgentSystemPrompt({
    agent: input.agent,
    firmName: input.firmName,
    today: input.today,
    sources: input.sources,
    instructions: [
      "Formato: responde solo JSON: {summary, proposals:[{caseId,clientId,title,description,actionType,payload}]}.",
      "summary: qué encontraste y qué propones, en menos de 150 palabras, con expedientes, nombres y fechas reales.",
      `actionType: ${actions.length ? actions.join("|") : "ninguno (devuelve proposals vacío)"}. caseId debe ser uno de los casos recibidos.`,
      "Fechas dueDate en formato AAAA-MM-DD; al calcular plazos procesales cuenta días hábiles en Perú.",
      input.trial
        ? "Esto es un ensayo de solo lectura: nada de lo que propongas se guardará ni se aplicará."
        : "Tus propuestas quedan pendientes de aprobación del abogado; no envíes nada externo.",
    ],
  });
  const userContent = JSON.stringify({
    tarea: input.trial ? "Haz tu ronda de hoy como ensayo." : "Haz tu ronda de trabajo.",
    event: input.event ?? null,
    ...contextPayload(input.context),
  });

  const order = (preferred === "anthropic" ? ["anthropic", "openai"] : ["openai", "anthropic"]) as Array<
    "anthropic" | "openai"
  >;

  for (const provider of order) {
    if (!canUseProvider(provider)) continue;
    try {
      if (provider === "anthropic") {
        const { maxTokens } = modelFor(input.agent.modelTier);
        const model =
          input.agent.modelTier === "haiku"
            ? haikuModel()
            : input.agent.modelTier === "sonnet"
              ? sonnetModel()
              : anthropicModel();
        const result = await callAnthropicMessages({
          model,
          maxTokens,
          system,
          messages: [{ role: "user", content: userContent }],
        });
        const parsed = parseRemoteDraftsText(result.text);
        if (parsed) {
          return { ...parsed, usage: result.usage, model: result.model, provider: "anthropic" };
        }
      } else {
        const maxTokens = input.agent.modelTier === "opus" ? LONG_MAX_TOKENS : MIN_MAX_TOKENS;
        const result = await callOpenAIChatWithUsage({
          temperature: 0.1,
          maxTokens,
          messages: [
            { role: "system", content: system },
            { role: "user", content: userContent },
          ],
        });
        const parsed = parseRemoteDraftsText(result.text);
        if (parsed) {
          return { ...parsed, usage: result.usage, model: result.model, provider: "openai" };
        }
      }
    } catch (error) {
      console.error(
        `[LexIA LLM] Agente ${input.logId}: falló ${provider}, probando respaldo: ${describeError(error)}`,
      );
    }
  }
  return null;
}

/**
 * Valida un borrador (sobre todo los del LLM): tipo de acción conocido y permitido
 * al agente, caso existente en el estudio y fechas ISO. Devuelve null si se descarta.
 */
function sanitizeDraft(
  raw: unknown,
  caseIds: Set<string>,
  clientIds: Set<string>,
  allowedActions: AgentActionType[],
  meetings: MeetingRecord[],
): DraftProposal | null {
  if (!raw || typeof raw !== "object") return null;
  const draft = raw as Record<string, unknown>;
  if (!isOneOf(draft.actionType, AGENT_ACTION_VALUES)) return null;
  if (!allowedActions.includes(draft.actionType)) return null;
  const caseId = typeof draft.caseId === "string" && caseIds.has(draft.caseId) ? draft.caseId : null;
  if (!caseId) return null;
  const title = typeof draft.title === "string" ? draft.title.trim().slice(0, 300) : "";
  if (!title) return null;
  const payload =
    draft.payload && typeof draft.payload === "object" && !Array.isArray(draft.payload)
      ? { ...(draft.payload as Record<string, unknown>) }
      : {};
  if ("dueDate" in payload && !isIsoDate(payload.dueDate)) delete payload.dueDate;
  if (draft.actionType === "generate_minutes" || typeof payload.meetingId === "string") {
    const byId = typeof payload.meetingId === "string" ? meetings.find((m) => m.id === payload.meetingId) : undefined;
    const matched = byId ?? meetings.find((m) => m.caseId === caseId && m.status === "draft") ?? meetings.find((m) => m.caseId === caseId);
    if (matched) {
      payload.meetingId = matched.id;
      payload.meetingCreatedBy = matched.createdBy;
    } else if (!("meetingCreatedBy" in payload)) {
      payload.meetingCreatedBy = null;
    }
  }
  return {
    caseId,
    clientId: typeof draft.clientId === "string" && clientIds.has(draft.clientId) ? draft.clientId : null,
    title,
    description: typeof draft.description === "string" ? draft.description.slice(0, 4000) : "",
    actionType: draft.actionType,
    payload,
  };
}

// ---------- Planificación compartida (runs reales y ensayos) ----------

export type AgentPlan = {
  drafts: DraftProposal[];
  discarded: number;
  context: AgentContext;
  steps: AgentTraceStep[];
  provider: "anthropic" | "openai" | "determinista";
  model: string | null;
  usage: LlmUsage | null;
  summary: string;
};

/** Mira los datos, piensa (con Claude o con reglas locales) y devuelve propuestas validadas. No escribe nada. */
export async function planAgentWork(input: {
  store: DataStore;
  firmId: string;
  agent: AgentDraftSpec & Pick<AgentRecord, "slug">;
  sources: Pick<AgentSourceRecord, "kind" | "title" | "content">[];
  today: string;
  event?: AgentEvent;
  trial?: boolean;
  logId: string;
}): Promise<AgentPlan> {
  const { store, firmId, agent, today } = input;
  // Los 5 agentes de LexIA conservan sus lecturas implícitas aunque se editen sus funciones.
  const implied: ReadTool[] = skillsFor(agent).includes("minutas") ? ["list_meetings"] : [];
  const [context, firm] = await Promise.all([
    gatherAgentContext(store, firmId, agent.allowedTools, implied),
    store.getFirm(firmId),
  ]);
  const caseIds = new Set(context.cases.map((item) => item.id));
  const clientIds = new Set(context.clients.map((item) => item.id));
  const allowedActions = actionsOf(agent.allowedTools);
  const steps = readSteps(context, today);
  if (input.sources.length) {
    steps.push({
      state: "leido",
      do: "Conocimiento propio del agente",
      area: "conocimiento",
      with: input.sources.map((source) => source.title).slice(0, 4).join(", ") + (input.sources.length > 4 ? "…" : ""),
    });
  }

  const remote = await remoteDrafts({
    agent,
    firmName: firm?.name ?? "el estudio",
    sources: input.sources,
    context,
    today,
    event: input.event,
    trial: input.trial,
    logId: input.logId,
  });
  steps.push({
    state: "nota",
    do: remote ? `Analizó con ${remote.model}` : "Analizó con las reglas locales de LexIA",
    area: "motor",
    with: remote ? TIERS[agent.modelTier].label : "Sin IA: no gasta tokens",
  });
  const rawDrafts: unknown[] = remote?.drafts ?? deterministicDrafts(agent, context, today, input.event);
  const drafts = rawDrafts
    .map((draft) => sanitizeDraft(draft, caseIds, clientIds, allowedActions, context.meetings))
    .filter((draft): draft is DraftProposal => draft !== null);
  const discarded = rawDrafts.length - drafts.length;
  if (discarded > 0) {
    steps.push({
      state: "error",
      do: `Descartó ${discarded} propuesta${discarded === 1 ? "" : "s"} no válida${discarded === 1 ? "" : "s"}`,
      area: "validacion",
      with: "Caso inexistente, acción no permitida o fecha inválida",
    });
  }
  return {
    drafts,
    discarded,
    context,
    steps,
    provider: remote ? remote.provider : "determinista",
    model: remote?.model ?? null,
    usage: remote?.usage ?? null,
    summary: remote?.summary ?? "",
  };
}

/** Paso de traza de una propuesta según la autonomía y la sensibilidad de la acción. */
export function proposalStep(
  draft: Pick<DraftProposal, "title" | "actionType">,
  autonomy: AgentRecord["autonomy"],
  outcome?: "executed" | "failed" | "pending",
): AgentTraceStep {
  const meta = ACTION_TOOLS[draft.actionType];
  if (outcome === "failed") return { state: "error", do: draft.title, area: meta.module, with: meta.title };
  if (outcome === "executed" || (outcome === undefined && appliesAlone(autonomy, draft.actionType))) {
    return { state: "hecho", do: draft.title, area: meta.module, with: meta.title };
  }
  return {
    state: "propuesto",
    do: draft.title,
    area: meta.module,
    with: `${meta.title}${meta.sensitive ? " · siempre pide aprobación" : ""}`,
  };
}

export type ActionOutcome = { ok: true } | { ok: false; error: string };

/** Aplica la acción de una propuesta. Nunca lanza: devuelve el motivo si no pudo aplicarse. */
export async function applyProposalAction(proposal: AgentProposalRecord, clock?: AgentClock): Promise<ActionOutcome> {
  const store = getStore();
  const today = resolveToday(clock);
  const firmId = proposal.firmId;
  const caseId = proposal.caseId;
  if (!caseId) return { ok: false, error: "La propuesta no tiene un caso asociado." };
  if (!isOneOf(proposal.actionType, AGENT_ACTION_VALUES)) {
    return { ok: false, error: "El tipo de acción de la propuesta no es válido." };
  }
  const matter = await store.getCase(firmId, caseId);
  if (!matter) return { ok: false, error: "El caso de la propuesta no existe en este estudio." };
  const payload = proposal.payload ?? {};

  try {
    if (proposal.actionType === "create_deadline") {
      const dueDate = payload.dueDate ?? today;
      if (!isIsoDate(dueDate)) return { ok: false, error: "La fecha del plazo no tiene el formato AAAA-MM-DD." };
      await store.upsertDeadline(firmId, {
        id: uid("plz"),
        caseId,
        title: String(payload.title ?? proposal.title).slice(0, 300),
        dueDate,
        kind: String(payload.kind ?? "procesal"),
        materia: String(payload.materia ?? ""),
        source: String(payload.source ?? "Propuesta de agente"),
        done: false,
      });
      return { ok: true };
    }

    if (proposal.actionType === "generate_minutes") {
      if (payload.dueDate !== undefined && !isIsoDate(payload.dueDate)) {
        return { ok: false, error: "La fecha del plazo de la minuta no tiene el formato AAAA-MM-DD." };
      }
      await store.createNote(firmId, {
        id: uid("note"),
        caseId,
        authorId: proposal.reviewedBy,
        body: String(payload.body ?? proposal.description),
        createdAt: new Date().toISOString(),
      });
      if (payload.dueDate) {
        await store.upsertDeadline(firmId, {
          id: uid("plz"),
          caseId,
          title: String(payload.deadlineTitle ?? proposal.title).slice(0, 300),
          dueDate: String(payload.dueDate),
          kind: "contractual",
          materia: "",
          source: "Secretario de Minutas",
          done: false,
        });
      }
      return { ok: true };
    }

    await store.createNote(firmId, {
      id: uid("note"),
      caseId,
      authorId: proposal.reviewedBy,
      body: String(payload.body ?? `${proposal.title}. ${proposal.description}`),
      createdAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "No se pudo aplicar la acción." };
  }
}

export async function runAgent(
  firmId: string,
  agentId: string,
  options: {
    triggerType: AgentTriggerType;
    triggerPayload?: Record<string, unknown>;
    event?: AgentEvent;
    depth?: number;
    clock?: AgentClock;
  },
) {
  const store = getStore();
  const today = resolveToday(options.clock);
  const agent = await store.getAgent(firmId, agentId);
  // Un agente archivado conserva su historial, pero ya no se ejecuta.
  if (!agent || agent.archivedAt) throw new NotFoundError("Agente no encontrado.");
  if (!agent.enabled) {
    return { skipped: true as const, reason: "El agente está inactivo." };
  }
  const depth = options.depth ?? 0;
  if (depth > MAX_AGENT_DEPTH) {
    return { skipped: true as const, reason: "Se alcanzó la profundidad máxima de delegación." };
  }
  // El límite diario se mide con el reloj real de Lima: las ejecuciones se sellan con la hora real,
  // aunque el análisis use un `clock` inyectado (pruebas o reprocesos).
  const used = await store.countAgentRunsToday(firmId, agent.id, limaToday());
  if (used >= agent.dailyLimit) {
    return { skipped: true as const, reason: "Se alcanzó el límite diario del agente." };
  }

  const run: AgentRunRecord = {
    id: uid("run"),
    firmId,
    agentId: agent.id,
    triggerType: options.triggerType,
    triggerPayload: options.triggerPayload ?? {},
    status: "en curso",
    summary: "",
    trace: [],
    tokensIn: 0,
    tokensOut: 0,
    estimatedCostUsd: 0,
    startedAt: new Date().toISOString(),
    finishedAt: null,
  };
  await store.upsertAgentRun(run);

  try {
    const sources = await store.listAgentSources(firmId, agent.id);
    const plan = await planAgentWork({ store, firmId, agent, sources, today, event: options.event, logId: agent.id });
    if (plan.context.reads.includes("list_meetings")) {
      run.triggerPayload = { ...run.triggerPayload, readsMeetings: true };
    }
    const { drafts } = plan;
    const steps = [...plan.steps];
    const proposals: AgentProposalRecord[] = [];

    if (agent.autonomy !== "observe") {
      const pending = await store.listAgentProposals(firmId, "pending");
      for (const draft of drafts) {
        const duplicate = pending.some(
          (item) =>
            item.agentId === agent.id &&
            item.caseId === draft.caseId &&
            item.actionType === draft.actionType &&
            item.title === draft.title,
        );
        if (duplicate) continue;
        const now = new Date().toISOString();
        let proposal: AgentProposalRecord = {
          id: uid("prp"),
          firmId,
          agentId: agent.id,
          runId: run.id,
          caseId: draft.caseId,
          clientId: draft.clientId,
          title: draft.title,
          description: draft.description,
          actionType: draft.actionType,
          payload: draft.payload ?? {},
          status: "pending",
          reviewedBy: null,
          reviewedAt: null,
          createdAt: now,
        };
        // «Hace lo que no es delicado»: lo delicado (plazos, minutas, seguimiento al cliente) igual espera aprobación.
        if (appliesAlone(agent.autonomy, draft.actionType)) {
          const outcome = await applyProposalAction(proposal, options.clock);
          proposal = {
            ...proposal,
            status: outcome.ok ? "executed" : "failed",
            reviewedAt: now,
            payload: outcome.ok ? proposal.payload : { ...proposal.payload, error: outcome.error },
          };
        }
        await store.upsertAgentProposal(proposal);
        proposals.push(proposal);
        steps.push(
          proposalStep(
            draft,
            agent.autonomy,
            proposal.status === "executed" ? "executed" : proposal.status === "failed" ? "failed" : "pending",
          ),
        );
        if (proposal.status === "pending") pending.push(proposal);
      }
    } else {
      for (const draft of drafts) {
        steps.push({ state: "nota", do: draft.title, area: ACTION_TOOLS[draft.actionType].module, with: "Solo avisa" });
      }
    }

    const usage = plan.usage;
    run.status = "completado";
    const base =
      agent.autonomy === "observe"
        ? `${agent.name} observó ${drafts.length} hallazgo${drafts.length === 1 ? "" : "s"} sin crear propuestas.`
        : `${agent.name} generó ${proposals.length} propuesta${proposals.length === 1 ? "" : "s"}.`;
    run.summary = plan.summary ? `${base}\n\n${plan.summary}` : base;
    run.trace = steps;
    run.tokensIn = usage?.inputTokens ?? 0;
    run.tokensOut = usage?.outputTokens ?? 0;
    run.estimatedCostUsd = plan.model ? estimateCostUsd(plan.model, usage) : 0;
    run.finishedAt = new Date().toISOString();
    await store.upsertAgentRun(run);
    return { skipped: false as const, run, proposals, observed: drafts.length };
  } catch (error) {
    run.status = "fallido";
    run.summary = "La ejecución del agente falló antes de completarse.";
    run.finishedAt = new Date().toISOString();
    await store.upsertAgentRun(run).catch(() => undefined);
    throw error;
  }
}

/**
 * Ronda diaria de un estudio, o de todos los estudios si no se indica (cron).
 * Corren los agentes con ronda diaria y, si hay plazos dentro de la ventana, los
 * que esperan el disparador deadline.upcoming.
 */
export async function runDailyRound(firmId?: string, clock?: AgentClock) {
  const store = getStore();
  const today = resolveToday(clock);
  const firmIds = firmId ? [firmId] : await store.listFirmIds();
  const results = [];
  for (const id of firmIds) {
    const active = (await store.listAgents(id)).filter((agent) => agent.enabled);
    const waitsDeadlines = active.some((agent) => !agent.runDaily && agent.triggers.includes("deadline.upcoming"));
    const upcoming = waitsDeadlines
      ? (await store.listDeadlines(id)).filter((item) => {
          const remaining = daysBetween(today, item.dueDate);
          return !item.done && remaining >= 0 && remaining <= UPCOMING_DEADLINE_DAYS;
        }).length
      : 0;
    for (const agent of active) {
      const byDeadline = !agent.runDaily && upcoming > 0 && agent.triggers.includes("deadline.upcoming");
      if (!agent.runDaily && !byDeadline) continue;
      try {
        results.push(
          await runAgent(
            id,
            agent.id,
            byDeadline
              ? {
                  triggerType: "event",
                  triggerPayload: { type: "deadline.upcoming", count: upcoming },
                  event: { type: "deadline.upcoming", payload: { count: upcoming } },
                  clock,
                }
              : { triggerType: "daily_round", triggerPayload: { day: today }, clock },
          ),
        );
      } catch (error) {
        results.push({
          skipped: true as const,
          reason: error instanceof Error ? error.message : "El agente falló.",
        });
      }
    }
  }
  return results;
}

export async function emitAgentEvent(firmId: string, event: AgentEvent, clock?: AgentClock) {
  const depth = event.depth ?? 0;
  if (depth > MAX_AGENT_DEPTH) return [];
  const store = getStore();
  const agents = (await store.listAgents(firmId)).filter(
    (agent) => agent.enabled && agent.triggers.includes(event.type),
  );
  const results = [];
  for (const agent of agents) {
    try {
      results.push(
        await runAgent(firmId, agent.id, {
          triggerType: "event",
          triggerPayload: { type: event.type, ...(event.payload ?? {}) },
          event,
          depth,
          clock,
        }),
      );
    } catch (error) {
      console.error(`[LexIA] El agente ${agent.id} falló con el evento ${event.type}:`, error);
    }
  }
  return results;
}

/**
 * Aprueba o rechaza una propuesta. Primero la reclama de forma atómica (solo si
 * sigue `pending`); si otro usuario ya la decidió, lanza ConflictError (409).
 * Si la acción no puede aplicarse, la propuesta queda en `failed`.
 */
export async function decideProposal(input: {
  firmId: string;
  id: string;
  decision: "approve" | "reject";
  reviewerId?: string;
  edits?: { title?: string; description?: string; payload?: Record<string, unknown> };
  clock?: AgentClock;
}) {
  const store = getStore();
  const now = new Date().toISOString();
  const claimed = await store.claimAgentProposal(input.firmId, input.id, {
    status: input.decision === "reject" ? "rejected" : "approved",
    reviewedBy: input.reviewerId ?? null,
    reviewedAt: now,
  });
  if (!claimed) {
    const existing = await store.getAgentProposal(input.firmId, input.id);
    if (!existing) throw new NotFoundError("Propuesta no encontrada.");
    throw new ConflictError("La propuesta ya fue revisada.");
  }

  const edited: AgentProposalRecord = {
    ...claimed,
    title: input.edits?.title?.trim().slice(0, 300) || claimed.title,
    description: input.edits?.description?.trim().slice(0, 4000) || claimed.description,
    payload: input.edits?.payload ? { ...claimed.payload, ...input.edits.payload } : claimed.payload,
  };

  if (input.decision === "reject") {
    await store.upsertAgentProposal(edited);
    return edited;
  }

  const outcome = await applyProposalAction(edited, input.clock);
  const next: AgentProposalRecord = outcome.ok
    ? { ...edited, status: "executed" }
    : { ...edited, status: "failed", payload: { ...edited.payload, error: outcome.error } };
  await store.upsertAgentProposal(next);
  return next;
}

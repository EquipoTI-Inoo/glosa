import { randomBytes } from "node:crypto";
import { getStore } from "@/lib/db";
import type { DataStore } from "@/lib/db/types";
import { ConflictError, NotFoundError } from "@/lib/http";
import {
  MIN_MAX_TOKENS,
  anthropicModel,
  callAnthropicMessages,
  estimateCostUsd,
  haikuModel,
  type LlmUsage,
} from "@/lib/llm/anthropic";
import { buildAlexiaSystemPrompt } from "@/lib/llm/prompt";
import { canUseProvider, describeError } from "@/lib/llm/config";
import { addDays, daysBetween, limaToday } from "@/lib/time";
import { AGENT_ACTION_VALUES, isIsoDate, isOneOf } from "@/lib/validation";
import type { Matter } from "@/lib/types";
import {
  MAX_AGENT_DEPTH,
  type AgentActionType,
  type AgentEvent,
  type AgentProposalRecord,
  type AgentRecord,
  type AgentRunRecord,
  type AgentTriggerType,
} from "@/lib/agents/types";

/** Reloj inyectable: por defecto la fecha actual en America/Lima. */
export type AgentClock = { today?: string };

function resolveToday(clock?: AgentClock) {
  return clock?.today && isIsoDate(clock.today) ? clock.today : limaToday();
}

type DraftProposal = {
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

async function deterministicDrafts(
  store: DataStore,
  firmId: string,
  agent: AgentRecord,
  today: string,
  event?: AgentEvent,
): Promise<DraftProposal[]> {
  const [cases, clients, deadlines, documents] = await Promise.all([
    store.listCases(firmId),
    store.listClients(firmId),
    store.listDeadlines(firmId),
    store.listDocuments(firmId),
  ]);
  const drafts: DraftProposal[] = [];

  if (agent.slug === "vigilante-plazos") {
    for (const deadline of deadlines.filter((item) => !item.done)) {
      const remaining = daysBetween(today, deadline.dueDate);
      if (remaining < 0 || remaining > 14) continue;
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
          source: `Vigilante de Plazos · ${deadline.source}`,
        },
      });
    }
  }

  if (agent.slug === "monitor-casos") {
    for (const matter of cases.filter((item) => item.status !== "cerrado")) {
      const idle = daysBetween(matter.updatedAt, today);
      if (idle < 7) continue;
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

  if (agent.slug === "analista-documental") {
    const uploadedId = typeof event?.payload?.documentId === "string" ? event.payload.documentId : null;
    const uploaded = uploadedId ? documents.find((item) => item.id === uploadedId) : documents[0];
    const caseId = (typeof event?.payload?.caseId === "string" ? event.payload.caseId : uploaded?.caseId) ?? null;
    const matter = cases.find((item) => item.id === caseId);
    if (uploaded || event?.type === "document.uploaded") {
      drafts.push({
        caseId,
        clientId: matter?.clientId ?? null,
        title: `Revisar archivo ${uploaded?.originalName ?? event?.payload?.originalName ?? "subido"}`,
        description: "El archivo quedó en el caso. Propongo una alerta de revisión humana antes de usarlo en un escrito.",
        actionType: "flag_risk",
        payload: {
          body: `Alerta documental: revisar ${uploaded?.originalName ?? "el archivo subido"} y contrastarlo con el expediente antes de circularlo.`,
        },
      });
    }
  }

  if (agent.slug === "secretario-minutas") {
    // Solo reuniones reales pendientes del estudio. Sin reuniones pendientes no hay propuestas.
    const stored = await store.listMeetings({ firmId, userId: "", privileged: true });
    for (const meeting of stored.filter((item) => item.status === "draft" && item.caseId)) {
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
        },
      });
    }
  }

  if (agent.slug === "coordinador-clientes") {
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

type RemoteDrafts = { drafts: unknown[]; usage: LlmUsage | null; model: string };

async function anthropicDrafts(
  store: DataStore,
  firmId: string,
  agent: AgentRecord,
  today: string,
  event?: AgentEvent,
): Promise<RemoteDrafts | null> {
  if (!canUseProvider("anthropic")) return null;
  const [cases, clients, deadlines] = await Promise.all([
    store.listCases(firmId),
    store.listClients(firmId),
    store.listDeadlines(firmId),
  ]);
  const model = agent.modelTier === "haiku" ? haikuModel() : anthropicModel();
  try {
    const result = await callAnthropicMessages({
      model,
      maxTokens: MIN_MAX_TOKENS,
      system: buildAlexiaSystemPrompt({
        role: `un agente interno proactivo ("${agent.name}") del Equipo IA`,
        today,
        instructions: [
          "Formato: responde solo JSON: {proposals:[{caseId,clientId,title,description,actionType,payload}]}.",
          `actionType: ${AGENT_ACTION_VALUES.join("|")}. caseId debe ser uno de los casos recibidos.`,
          "Fechas dueDate en formato AAAA-MM-DD; al calcular plazos procesales cuenta días hábiles en Perú.",
          "Tus propuestas quedan pendientes de aprobación del abogado; no envíes nada externo.",
        ],
      }),
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            agent: { name: agent.name, mission: agent.mission, instructions: agent.instructions },
            event: event ?? null,
            cases,
            clients,
            deadlines,
          }),
        },
      ],
    });
    const start = result.text.indexOf("{");
    const end = result.text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(result.text.slice(start, end + 1)) as { proposals?: unknown };
    if (!Array.isArray(parsed.proposals)) return null;
    return { drafts: parsed.proposals, usage: result.usage, model: result.model };
  } catch (error) {
    console.error(`[LexIA LLM] Agente ${agent.id}: se usan reglas locales por error de Anthropic: ${describeError(error)}`);
    return null;
  }
}

/**
 * Valida un borrador (sobre todo los del LLM): tipo de acción conocido, caso
 * existente en el estudio y fechas ISO. Devuelve null si se descarta.
 */
function sanitizeDraft(raw: unknown, caseIds: Set<string>, clientIds: Set<string>): DraftProposal | null {
  if (!raw || typeof raw !== "object") return null;
  const draft = raw as Record<string, unknown>;
  if (!isOneOf(draft.actionType, AGENT_ACTION_VALUES)) return null;
  const caseId = typeof draft.caseId === "string" && caseIds.has(draft.caseId) ? draft.caseId : null;
  if (!caseId) return null;
  const title = typeof draft.title === "string" ? draft.title.trim().slice(0, 300) : "";
  if (!title) return null;
  const payload =
    draft.payload && typeof draft.payload === "object" && !Array.isArray(draft.payload)
      ? { ...(draft.payload as Record<string, unknown>) }
      : {};
  if ("dueDate" in payload && !isIsoDate(payload.dueDate)) delete payload.dueDate;
  return {
    caseId,
    clientId: typeof draft.clientId === "string" && clientIds.has(draft.clientId) ? draft.clientId : null,
    title,
    description: typeof draft.description === "string" ? draft.description.slice(0, 4000) : "",
    actionType: draft.actionType,
    payload,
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
  if (!agent) throw new NotFoundError("Agente no encontrado.");
  if (!agent.enabled) {
    return { skipped: true as const, reason: "El agente está inactivo." };
  }
  const depth = options.depth ?? 0;
  if (depth > MAX_AGENT_DEPTH) {
    return { skipped: true as const, reason: "Se alcanzó la profundidad máxima de delegación." };
  }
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

  const [cases, clients] = await Promise.all([store.listCases(firmId), store.listClients(firmId)]);
  const caseIds = new Set(cases.map((item) => item.id));
  const clientIds = new Set(clients.map((item) => item.id));

  const remote = await anthropicDrafts(store, firmId, agent, today, options.event);
  const rawDrafts: unknown[] = remote?.drafts ?? (await deterministicDrafts(store, firmId, agent, today, options.event));
  const drafts = rawDrafts
    .map((draft) => sanitizeDraft(draft, caseIds, clientIds))
    .filter((draft): draft is DraftProposal => draft !== null);
  const discarded = rawDrafts.length - drafts.length;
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
      if (agent.autonomy === "execute") {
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
      if (proposal.status === "pending") pending.push(proposal);
    }
  }

  const usage = remote?.usage ?? null;
  run.status = "completado";
  run.summary =
    agent.autonomy === "observe"
      ? `${agent.name} observó ${drafts.length} hallazgo${drafts.length === 1 ? "" : "s"} sin crear propuestas.`
      : `${agent.name} generó ${proposals.length} propuesta${proposals.length === 1 ? "" : "s"}.`;
  run.trace = [
    { step: "contexto", cases: cases.length, today },
    { step: "motor", provider: remote ? "anthropic" : "determinista", model: remote?.model ?? null },
    { step: "validacion", discarded },
    { step: "autonomia", value: agent.autonomy },
  ];
  run.tokensIn = usage?.inputTokens ?? 0;
  run.tokensOut = usage?.outputTokens ?? 0;
  run.estimatedCostUsd = remote ? estimateCostUsd(remote.model, usage) : 0;
  run.finishedAt = new Date().toISOString();
  await store.upsertAgentRun(run);
  return { skipped: false as const, run, proposals, observed: drafts.length };
}

/** Ronda diaria de un estudio, o de todos los estudios si no se indica (cron). */
export async function runDailyRound(firmId?: string, clock?: AgentClock) {
  const store = getStore();
  const today = resolveToday(clock);
  const firmIds = firmId ? [firmId] : await store.listFirmIds();
  const results = [];
  for (const id of firmIds) {
    const agents = (await store.listAgents(id)).filter((agent) => agent.enabled && agent.runDaily);
    for (const agent of agents) {
      try {
        results.push(
          await runAgent(id, agent.id, { triggerType: "daily_round", triggerPayload: { day: today }, clock }),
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

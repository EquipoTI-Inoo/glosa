import { randomBytes } from "node:crypto";
import { meetingExamples } from "@/lib/data/meetings";
import { getStore } from "@/lib/db";
import { DEMO_FIRM_ID } from "@/lib/db/memory";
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

const TODAY = "2026-12-27";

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

function daysBetween(from: string, to: string) {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

async function deterministicDrafts(agent: AgentRecord, event?: AgentEvent): Promise<DraftProposal[]> {
  const store = getStore();
  const [cases, clients, deadlines, documents] = await Promise.all([
    store.listCases(),
    store.listClients(),
    store.listDeadlines(),
    store.listDocuments(),
  ]);
  const drafts: DraftProposal[] = [];

  if (agent.slug === "vigilante-plazos") {
    for (const deadline of deadlines.filter((item) => !item.done)) {
      const remaining = daysBetween(TODAY, deadline.dueDate);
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
          dueDate: remaining <= 1 ? TODAY : addDays(TODAY, 1),
          kind: deadline.kind,
          materia: deadline.materia,
          source: `Vigilante de Plazos · ${deadline.source}`,
        },
      });
    }
  }

  if (agent.slug === "monitor-casos") {
    for (const matter of cases.filter((item) => item.status !== "cerrado")) {
      const idle = daysBetween(matter.updatedAt, TODAY);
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
    const stored = await store.listMeetings();
    const pendingMeetings = stored.filter((item) => item.status === "draft");
    const source = pendingMeetings.length
      ? pendingMeetings.map((item) => ({
          matterId: item.caseId ?? "",
          title: item.title,
          text: item.summary || item.transcript,
        }))
      : meetingExamples;
    for (const meeting of source) {
      const matter = cases.find((item) => item.id === meeting.matterId);
      drafts.push({
        caseId: meeting.matterId || null,
        clientId: matter?.clientId ?? null,
        title: `Minuta pendiente: ${meeting.title}`,
        description: "Hay una reunión con acuerdos y plazos aún no cerrados. Propongo minuta y un plazo de seguimiento.",
        actionType: "generate_minutes",
        payload: {
          body: `Minuta propuesta · ${meeting.title}\n${meeting.text.slice(0, 600)}`,
          dueDate: addDays(TODAY, 2),
          deadlineTitle: `Cerrar minuta: ${meeting.title}`,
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

async function anthropicDrafts(agent: AgentRecord, event?: AgentEvent): Promise<DraftProposal[] | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const store = getStore();
  const [cases, clients, deadlines] = await Promise.all([
    store.listCases(),
    store.listClients(),
    store.listDeadlines(),
  ]);
  const model =
    agent.modelTier === "haiku"
      ? process.env.ANTHROPIC_HAIKU_MODEL || "claude-haiku-4-5"
      : process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1200,
        temperature: 0.1,
        system:
          "Eres un agente interno de LexIA. Responde solo JSON: {proposals:[{caseId,clientId,title,description,actionType,payload}]}. actionType: create_deadline|flag_risk|follow_up_client|generate_minutes|case_note. Español. No envíes nada externo.",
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
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((block) => block.type === "text")?.text ?? "";
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(text.slice(start, end + 1)) as { proposals?: DraftProposal[] };
    return Array.isArray(parsed.proposals) ? parsed.proposals : null;
  } catch {
    return null;
  }
}

export async function applyProposalAction(proposal: AgentProposalRecord) {
  const store = getStore();
  const caseId = proposal.caseId;
  if (!caseId) return;
  const payload = proposal.payload ?? {};

  if (proposal.actionType === "create_deadline") {
    await store.upsertDeadline({
      id: uid("plz"),
      caseId,
      title: String(payload.title ?? proposal.title),
      dueDate: String(payload.dueDate ?? TODAY),
      kind: String(payload.kind ?? "procesal"),
      materia: String(payload.materia ?? ""),
      source: String(payload.source ?? "Propuesta de agente"),
      done: false,
    });
    return;
  }

  if (proposal.actionType === "generate_minutes") {
    await store.createNote({
      id: uid("note"),
      caseId,
      authorId: proposal.reviewedBy,
      body: String(payload.body ?? proposal.description),
      createdAt: new Date().toISOString(),
    });
    if (payload.dueDate) {
      await store.upsertDeadline({
        id: uid("plz"),
        caseId,
        title: String(payload.deadlineTitle ?? proposal.title),
        dueDate: String(payload.dueDate),
        kind: "contractual",
        materia: "",
        source: "Secretario de Minutas",
        done: false,
      });
    }
    return;
  }

  await store.createNote({
    id: uid("note"),
    caseId,
    authorId: proposal.reviewedBy,
    body: String(payload.body ?? `${proposal.title}. ${proposal.description}`),
    createdAt: new Date().toISOString(),
  });
}

export async function runAgent(
  agentId: string,
  options: {
    triggerType: AgentTriggerType;
    triggerPayload?: Record<string, unknown>;
    event?: AgentEvent;
    depth?: number;
  },
) {
  const store = getStore();
  const agent = await store.getAgent(agentId);
  if (!agent) throw new Error("Agente no encontrado.");
  if (!agent.enabled) {
    return { skipped: true as const, reason: "El agente está inactivo." };
  }
  const depth = options.depth ?? 0;
  if (depth > MAX_AGENT_DEPTH) {
    return { skipped: true as const, reason: "Se alcanzó la profundidad máxima de delegación." };
  }
  const today = new Date().toISOString().slice(0, 10);
  const used = await store.countAgentRunsToday(agent.id, today);
  if (used >= agent.dailyLimit) {
    return { skipped: true as const, reason: "Se alcanzó el límite diario del agente." };
  }

  const run: AgentRunRecord = {
    id: uid("run"),
    firmId: agent.firmId || DEMO_FIRM_ID,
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

  const remote = await anthropicDrafts(agent, options.event);
  const drafts = remote ?? (await deterministicDrafts(agent, options.event));
  const proposals: AgentProposalRecord[] = [];

  if (agent.autonomy !== "observe") {
    const pending = await store.listAgentProposals("pending");
    for (const draft of drafts) {
      const duplicate = pending.some(
        (item) =>
          item.agentId === agent.id &&
          item.caseId === draft.caseId &&
          item.actionType === draft.actionType &&
          item.title === draft.title,
      );
      if (duplicate) continue;
      const proposal: AgentProposalRecord = {
        id: uid("prp"),
        firmId: agent.firmId || DEMO_FIRM_ID,
        agentId: agent.id,
        runId: run.id,
        caseId: draft.caseId,
        clientId: draft.clientId,
        title: draft.title,
        description: draft.description,
        actionType: draft.actionType,
        payload: draft.payload ?? {},
        status: agent.autonomy === "execute" ? "executed" : "pending",
        reviewedBy: null,
        reviewedAt: agent.autonomy === "execute" ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
      };
      await store.upsertAgentProposal(proposal);
      if (agent.autonomy === "execute") await applyProposalAction(proposal);
      proposals.push(proposal);
      pending.push(proposal);
    }
  }

  run.status = "completado";
  run.summary =
    agent.autonomy === "observe"
      ? `${agent.name} observó ${drafts.length} hallazgo${drafts.length === 1 ? "" : "s"} sin crear propuestas.`
      : `${agent.name} generó ${proposals.length} propuesta${proposals.length === 1 ? "" : "s"}.`;
  run.trace = [
    { step: "contexto", cases: (await store.listCases()).length },
    { step: "motor", provider: remote ? "anthropic" : "determinista" },
    { step: "autonomia", value: agent.autonomy },
  ];
  run.tokensIn = remote ? 800 : 0;
  run.tokensOut = remote ? 400 : 0;
  run.estimatedCostUsd = remote ? 0.012 : 0;
  run.finishedAt = new Date().toISOString();
  await store.upsertAgentRun(run);
  return { skipped: false as const, run, proposals, observed: drafts.length };
}

export async function runDailyRound() {
  const store = getStore();
  const agents = (await store.listAgents()).filter((agent) => agent.enabled && agent.runDaily);
  const results = [];
  for (const agent of agents) {
    results.push(
      await runAgent(agent.id, {
        triggerType: "daily_round",
        triggerPayload: { day: TODAY },
      }),
    );
  }
  return results;
}

export async function emitAgentEvent(event: AgentEvent) {
  const depth = event.depth ?? 0;
  if (depth > MAX_AGENT_DEPTH) return [];
  const store = getStore();
  const agents = (await store.listAgents()).filter(
    (agent) => agent.enabled && agent.triggers.includes(event.type),
  );
  const results = [];
  for (const agent of agents) {
    results.push(
      await runAgent(agent.id, {
        triggerType: "event",
        triggerPayload: { type: event.type, ...(event.payload ?? {}) },
        event,
        depth,
      }),
    );
  }
  return results;
}

export async function decideProposal(input: {
  id: string;
  decision: "approve" | "reject";
  reviewerId?: string;
  edits?: { title?: string; description?: string; payload?: Record<string, unknown> };
}) {
  const store = getStore();
  const proposal = await store.getAgentProposal(input.id);
  if (!proposal) throw new Error("Propuesta no encontrada.");
  if (proposal.status !== "pending") throw new Error("La propuesta ya fue revisada.");

  const next: AgentProposalRecord = {
    ...proposal,
    title: input.edits?.title?.trim() || proposal.title,
    description: input.edits?.description?.trim() || proposal.description,
    payload: input.edits?.payload ? { ...proposal.payload, ...input.edits.payload } : proposal.payload,
    reviewedBy: input.reviewerId ?? null,
    reviewedAt: new Date().toISOString(),
    status: input.decision === "reject" ? "rejected" : "executed",
  };
  if (input.decision === "approve") {
    await applyProposalAction(next);
  }
  await store.upsertAgentProposal(next);
  return next;
}

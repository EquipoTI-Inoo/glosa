import { randomBytes } from "node:crypto";
import { emitAgentEvent } from "@/lib/agents/engine";
import { getStore } from "@/lib/db";
import type { AccessScope } from "@/lib/db/types";
import { NotFoundError, runInBackground } from "@/lib/http";
import { analyzeMeetingSmart } from "@/lib/meetings/analyze";
import type { MeetingRecord } from "@/lib/meetings/types";
import type { Agreement } from "@/lib/modules/types";
import {
  MEETING_SOURCE_VALUES,
  MEETING_STATUS_VALUES,
  ValidationError,
  enumField,
  isIsoDate,
  optionalText,
  stringArray,
} from "@/lib/validation";

function uid(prefix: string) {
  return `${prefix}-${randomBytes(6).toString("hex")}`;
}

/** Campos que el cliente puede enviar. id, firmId y createdBy nunca se toman del body. */
export const MEETING_FIELDS = [
  "caseId",
  "clientId",
  "title",
  "source",
  "meetingUrl",
  "startedAt",
  "durationSeconds",
  "transcript",
  "summary",
  "agreements",
  "risks",
  "openQuestions",
  "participants",
  "emailDraft",
  "status",
] as const;

export type MeetingInput = Partial<Omit<MeetingRecord, "id" | "firmId" | "createdBy" | "createdAt" | "updatedAt">>;

function parseAgreements(value: unknown): Agreement[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new ValidationError("Los acuerdos deben enviarse como una lista.");
  return value.slice(0, 200).map((raw, index) => {
    const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const dueDate = typeof item.dueDate === "string" ? item.dueDate.trim() : "";
    if (dueDate && !isIsoDate(dueDate)) {
      throw new ValidationError(`La fecha del acuerdo ${index + 1} debe tener el formato AAAA-MM-DD.`);
    }
    return {
      id: typeof item.id === "string" && item.id ? item.id.slice(0, 80) : `agr-${index}`,
      text: typeof item.text === "string" ? item.text.slice(0, 2000) : "",
      owner: typeof item.owner === "string" ? item.owner.slice(0, 200) : "Por asignar",
      dueDate,
    };
  });
}

/** Valida y filtra el body de una reunión (lista blanca + enums). */
export function parseMeetingInput(body: Record<string, unknown> | null | undefined): MeetingInput {
  const raw = body ?? {};
  const input: MeetingInput = {};
  if ("caseId" in raw) input.caseId = typeof raw.caseId === "string" && raw.caseId ? raw.caseId : null;
  if ("clientId" in raw) input.clientId = typeof raw.clientId === "string" && raw.clientId ? raw.clientId : null;
  if ("title" in raw) input.title = optionalText(raw.title, 300);
  if ("source" in raw) input.source = enumField(raw.source, MEETING_SOURCE_VALUES, "El origen de la reunión", "manual");
  if ("status" in raw) input.status = enumField(raw.status, MEETING_STATUS_VALUES, "El estado de la reunión", "draft");
  if ("meetingUrl" in raw) input.meetingUrl = optionalText(raw.meetingUrl, 2000) ?? "";
  if ("startedAt" in raw) {
    if (raw.startedAt === null || raw.startedAt === "") input.startedAt = null;
    else if (typeof raw.startedAt === "string" && !Number.isNaN(Date.parse(raw.startedAt))) {
      input.startedAt = new Date(raw.startedAt).toISOString();
    } else throw new ValidationError("La fecha de inicio de la reunión no es válida.");
  }
  if ("durationSeconds" in raw) {
    const value = Number(raw.durationSeconds);
    if (!Number.isFinite(value) || value < 0) throw new ValidationError("La duración de la reunión no es válida.");
    input.durationSeconds = Math.round(value);
  }
  if ("transcript" in raw) input.transcript = optionalText(raw.transcript, 200000) ?? "";
  if ("summary" in raw) input.summary = optionalText(raw.summary, 50000) ?? "";
  if ("emailDraft" in raw) input.emailDraft = optionalText(raw.emailDraft, 50000) ?? "";
  if ("agreements" in raw) input.agreements = parseAgreements(raw.agreements);
  if ("risks" in raw) input.risks = stringArray(raw.risks) ?? [];
  if ("openQuestions" in raw) input.openQuestions = stringArray(raw.openQuestions) ?? [];
  if ("participants" in raw) input.participants = stringArray(raw.participants) ?? [];
  return input;
}

/** Resuelve caso y cliente dentro del estudio. Un caso de otro estudio se rechaza. */
async function resolveLinks(firmId: string, caseId: string | null | undefined, clientId: string | null | undefined) {
  const store = getStore();
  if (caseId) {
    const matter = await store.getCase(firmId, caseId);
    if (!matter) throw new ValidationError("El caso indicado no existe en este estudio.");
    return { caseId: matter.id, clientId: matter.clientId || null };
  }
  if (clientId) {
    const client = await store.getClient(firmId, clientId);
    if (!client) throw new ValidationError("El cliente indicado no existe en este estudio.");
    return { caseId: null, clientId: client.id };
  }
  return { caseId: null, clientId: null };
}

export type AgentMode = "background" | "await" | "skip";

async function notifyAgents(firmId: string, meeting: MeetingRecord, mode: AgentMode) {
  const pending = meeting.status === "draft" || meeting.agreements.some((item) => item.dueDate);
  if (!pending || mode === "skip") return;
  const task = () =>
    emitAgentEvent(firmId, {
      type: "meeting.pending_minutes",
      payload: { meetingId: meeting.id, caseId: meeting.caseId, title: meeting.title },
    });
  if (mode === "await") await task();
  else runInBackground("meeting.pending_minutes", task);
}

/** Crea una reunión nueva del usuario en su estudio. */
export async function saveMeeting(scope: AccessScope, input: MeetingInput, options: { agents?: AgentMode } = {}) {
  const store = getStore();
  const links = await resolveLinks(scope.firmId, input.caseId, input.clientId);
  const now = new Date().toISOString();
  const meeting: MeetingRecord = {
    id: uid("mtg"),
    firmId: scope.firmId,
    caseId: links.caseId,
    clientId: links.clientId,
    title: input.title?.trim() || "Reunión del estudio",
    source: input.source ?? "manual",
    meetingUrl: input.meetingUrl ?? "",
    startedAt: input.startedAt ?? now,
    durationSeconds: input.durationSeconds ?? 0,
    transcript: input.transcript ?? "",
    summary: input.summary ?? "",
    agreements: input.agreements ?? [],
    risks: input.risks ?? [],
    openQuestions: input.openQuestions ?? [],
    participants: input.participants ?? [],
    emailDraft: input.emailDraft ?? "",
    status: input.status ?? "draft",
    createdBy: scope.userId || null,
    createdAt: now,
    updatedAt: now,
  };
  const saved = await store.upsertMeeting(meeting);
  await notifyAgents(scope.firmId, saved, options.agents ?? "background");
  return saved;
}

/** Actualiza una reunión accesible para el usuario (dueño, o admin/socio del estudio). */
export async function updateMeeting(scope: AccessScope, id: string, input: MeetingInput) {
  const store = getStore();
  const current = await store.getMeeting(scope, id);
  if (!current) throw new NotFoundError("Reunión no encontrada.");
  const links =
    "caseId" in input || "clientId" in input
      ? await resolveLinks(scope.firmId, input.caseId ?? null, input.clientId ?? null)
      : { caseId: current.caseId, clientId: current.clientId };
  const next: MeetingRecord = {
    ...current,
    ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
    ...links,
    id: current.id,
    firmId: current.firmId,
    createdBy: current.createdBy,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };
  return store.upsertMeeting(next);
}

export async function analyzeAndMaybeSave(input: {
  scope?: AccessScope;
  text: string;
  persist?: boolean;
  meetingId?: string | null;
  meeting?: MeetingInput;
  agents?: AgentMode;
}) {
  const analysis = await analyzeMeetingSmart(input.text);
  if (!input.persist || !input.scope) return { analysis, meeting: null };
  const fields: MeetingInput = {
    ...input.meeting,
    transcript: input.text,
    summary: analysis.minute || analysis.summary,
    agreements: analysis.agreements,
    risks: analysis.risks,
    openQuestions: analysis.questions,
    participants: analysis.participants,
    emailDraft: analysis.email,
  };
  const meeting = input.meetingId
    ? await updateMeeting(input.scope, input.meetingId, fields)
    : await saveMeeting(input.scope, fields, { agents: input.agents });
  return { analysis, meeting };
}

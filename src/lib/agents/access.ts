/**
 * Visibilidad y armado de agentes desde el estudio (lado servidor).
 * Un agente con owner_id es personal: solo esa persona lo ve, lo edita, lo ejecuta
 * y decide sus propuestas (Reach.php de Nortia, alcance «personal»).
 */

import { randomBytes } from "node:crypto";
import type { AgentInput } from "@/lib/agents/input";
import { DAILY_TRIGGER, lookFor } from "@/lib/agents/studio";
import type { AgentProposalRecord, AgentRecord, AgentSourceRecord } from "@/lib/agents/types";
import { canManageUsers, type RoleId } from "@/lib/auth/session";
import type { DataStore } from "@/lib/db/types";

export type Viewer = { id: string; firmId: string; role?: RoleId };

export function canSeeAgent(agent: Pick<AgentRecord, "ownerId">, viewer: Pick<Viewer, "id">) {
  return !agent.ownerId || agent.ownerId === viewer.id;
}

/**
 * Una propuesta nacida de una reunión hereda la privacidad de esa reunión:
 * solo la ve y decide su creador o un admin/socio del mismo estudio.
 */
export function canSeeProposal(
  proposal: Pick<AgentProposalRecord, "actionType" | "payload">,
  agent: Pick<AgentRecord, "ownerId"> | null | undefined,
  viewer: Pick<Viewer, "id" | "role">,
) {
  if (agent && !canSeeAgent(agent, viewer)) return false;
  const payload = proposal.payload ?? {};
  const fromMeeting =
    proposal.actionType === "generate_minutes" ||
    typeof payload.meetingId === "string" ||
    "meetingCreatedBy" in payload;
  if (fromMeeting && (!viewer.role || !canManageUsers(viewer.role))) {
    const creator = typeof payload.meetingCreatedBy === "string" ? payload.meetingCreatedBy : null;
    if (!creator || creator !== viewer.id) return false;
  }
  return true;
}

/** Agente activo (no archivado) y visible para quien consulta, o null (se responde 404). */
export async function findVisibleAgent(store: DataStore, viewer: Viewer, id: string) {
  const agent = await store.getAgent(viewer.firmId, id);
  if (!agent || agent.archivedAt || !canSeeAgent(agent, viewer)) return null;
  return agent;
}

export type AgentDirectoryEntry = Pick<AgentRecord, "id" | "name" | "slug" | "look"> & { archived: boolean };

/**
 * Agentes que aparecen en runs o propuestas, incluidos los archivados (para mostrar su
 * nombre en el historial). Devuelve también los ids que el usuario no puede ver.
 */
export async function agentDirectory(store: DataStore, viewer: Viewer, ids: string[]) {
  const active = await store.listAgents(viewer.firmId);
  const known = new Map(active.map((agent) => [agent.id, agent]));
  for (const id of new Set(ids)) {
    if (known.has(id)) continue;
    const agent = await store.getAgent(viewer.firmId, id);
    if (agent) known.set(id, agent);
  }
  const hidden = new Set<string>();
  const directory: AgentDirectoryEntry[] = [];
  for (const agent of known.values()) {
    if (!canSeeAgent(agent, viewer)) {
      hidden.add(agent.id);
      continue;
    }
    directory.push({ id: agent.id, name: agent.name, slug: agent.slug, look: agent.look, archived: Boolean(agent.archivedAt) });
  }
  return { directory, hidden };
}

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "agente"}-${randomBytes(4).toString("hex")}`;
}

/** La ronda diaria se guarda en runDaily y también como disparador «daily_round». */
function syncDaily(triggers: string[], runDaily: boolean) {
  const events = triggers.filter((trigger) => trigger !== DAILY_TRIGGER);
  return runDaily ? [DAILY_TRIGGER, ...events] : events;
}

/** Agente nuevo a partir de lo que llegó del estudio (o de la API simple, con solo el nombre). */
export function newAgentFrom(input: AgentInput & { name: string }, viewer: Viewer, now: string): AgentRecord {
  const slug = slugify(input.name);
  const runDaily = input.runDaily ?? false;
  return {
    id: `agt-${randomBytes(6).toString("hex")}`,
    firmId: viewer.firmId,
    slug,
    name: input.name,
    role: input.role || "Agente interno",
    mission: input.mission ?? "",
    instructions: input.instructions ?? "",
    allowedTools: input.allowedTools ?? ["case_note"],
    triggers: syncDaily(input.triggers ?? (runDaily ? [DAILY_TRIGGER] : []), runDaily),
    autonomy: input.autonomy ?? "propose",
    runDaily,
    dailyLimit: input.dailyLimit ?? 6,
    modelTier: input.modelTier ?? "sonnet",
    enabled: input.enabled ?? true,
    look: input.look ?? lookFor(slug),
    tone: input.tone ?? "formal",
    rules: input.rules ?? [],
    prompt: input.prompt ?? "",
    ownerId: input.visibility === "personal" ? viewer.id : null,
    teamId: null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Aplica un PATCH sin tocar id, estudio, slug ni fechas de creación. */
export function patchAgent(current: AgentRecord, input: AgentInput, viewer: Viewer, now: string): AgentRecord {
  const { visibility, sources: _sources, ...fields } = input;
  void _sources;
  const defined = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  const next: AgentRecord = { ...current, ...defined, updatedAt: now };
  if (visibility) next.ownerId = visibility === "personal" ? viewer.id : null;
  if (input.runDaily !== undefined || input.triggers !== undefined) {
    next.triggers = syncDaily(next.triggers, next.runDaily);
  }
  return {
    ...next,
    id: current.id,
    firmId: current.firmId,
    slug: current.slug,
    createdAt: current.createdAt,
    archivedAt: current.archivedAt,
  };
}

/** Fuentes nuevas para el agente. Solo conserva ids (y fecha) de fuentes que ya eran suyas. */
export function sourceRecords(
  firmId: string,
  agentId: string,
  inputs: NonNullable<AgentInput["sources"]>,
  existing: AgentSourceRecord[],
  now: string,
): AgentSourceRecord[] {
  const mine = new Map(existing.map((source) => [source.id, source]));
  const used = new Set<string>();
  return inputs.map((source, index) => {
    const previous = source.id && !used.has(source.id) ? mine.get(source.id) : undefined;
    const id = previous ? previous.id : `src-${randomBytes(6).toString("hex")}`;
    used.add(id);
    return {
      id,
      firmId,
      agentId,
      kind: source.kind,
      title: source.title,
      content: source.content,
      meta: { ...(previous?.meta ?? {}), chars: source.content.length },
      // Mantiene el orden de la lista aunque se guarden en el mismo milisegundo.
      createdAt: previous?.createdAt ?? new Date(Date.parse(now) + index).toISOString(),
    };
  });
}

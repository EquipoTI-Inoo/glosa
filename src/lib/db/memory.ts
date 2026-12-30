import { clients as seedClients } from "@/lib/data/clients";
import { matters as seedCases } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import { seedDeadlines } from "@/lib/data/deadlines";
import { hashPassword } from "@/lib/auth/password";
import { ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import { isProduction } from "@/lib/runtime";
import { limaDate } from "@/lib/time";
import type { CaseDocument, ChatMessage, Client, Finding, Matter } from "@/lib/types";
import { defaultAgents } from "@/lib/agents/defaults";
import type {
  AgentJobRecord,
  AgentProposalRecord,
  AgentRecord,
  AgentRunRecord,
  AgentSourceRecord,
} from "@/lib/agents/types";
import { normalizeAgent } from "@/lib/agents/studio";
import type { ExtensionTokenRecord, MeetingRecord } from "@/lib/meetings/types";
import { DEMO_ASSETS, DEMO_CLIENT_LOGOS, DEMO_IDENTITY, DEMO_TEMPLATES } from "@/lib/identidad/demo-data";
import {
  EMPTY_IDENTITY,
  type BrandAssetRecord,
  type DocTemplateRecord,
  type DocTemplateView,
  type FirmIdentity,
} from "@/lib/identidad/types";
import type {
  AccessScope,
  CaseDeadlineRecord,
  CaseNoteRecord,
  DataStore,
  FirmRecord,
  LoginChallengeRecord,
  SessionRecord,
  ThreadRecord,
  UserRecord,
  UserTotpState,
} from "@/lib/db/types";

/**
 * Contraseña de las cuentas de demostración. Solo se usa para sembrar el modo
 * en memoria fuera de producción (o con LEXIA_DEMO_MODE=true) y nunca se envía
 * al navegador salvo en modo demo de desarrollo.
 */
export const DEMO_PASSWORD = "LexiaDemo2026!";
export const DEMO_FIRM_ID = "firm-vargas";
export const DEMO_FIRM_NAME = "Vargas & Asociados";

export const DEMO_ACCOUNTS: Array<{ id: string; email: string; name: string; role: RoleId }> = [
  { id: "usr-elena", email: "elena.vargas@estudio.pe", name: "Elena Vargas", role: "socio" },
  { id: "usr-mateo", email: "mateo.rios@estudio.pe", name: "Mateo Ríos", role: "abogado" },
  { id: "usr-lucia", email: "lucia.paredes@estudio.pe", name: "Lucía Paredes", role: "practicante" },
];

type Scoped<T> = T & { firmId: string };
type StoredFinding = Finding & { firmId: string; reviewId: string; caseId: string | null };

type MemoryState = {
  firms: FirmRecord[];
  users: UserRecord[];
  sessions: SessionRecord[];
  clients: Scoped<Client>[];
  cases: Scoped<Matter>[];
  documents: CaseDocument[];
  deadlines: CaseDeadlineRecord[];
  notes: CaseNoteRecord[];
  threads: ThreadRecord[];
  findings: StoredFinding[];
  agents: AgentRecord[];
  agentSources: AgentSourceRecord[];
  runs: AgentRunRecord[];
  proposals: AgentProposalRecord[];
  jobs: AgentJobRecord[];
  meetings: MeetingRecord[];
  extensionTokens: ExtensionTokenRecord[];
  totp: Record<string, UserTotpState>;
  recoveryCodes: Array<{ id: string; userId: string; codeHash: string; usedAt: string | null }>;
  loginChallenges: LoginChallengeRecord[];
  tourStates: Record<string, unknown>;
  identities: Record<string, FirmIdentity>;
  assets: BrandAssetRecord[];
  templates: DocTemplateRecord[];
};

/** Las cuentas demo existen en memoria fuera de producción o con LEXIA_DEMO_MODE=true. */
function shouldSeedDemo() {
  return !isProduction() || process.env.LEXIA_DEMO_MODE?.trim().toLowerCase() === "true";
}

function emptyState(): MemoryState {
  return {
    firms: [],
    users: [],
    sessions: [],
    clients: [],
    cases: [],
    documents: [],
    deadlines: [],
    notes: [],
    threads: [],
    findings: [],
    agents: [],
    agentSources: [],
    runs: [],
    proposals: [],
    jobs: [],
    meetings: [],
    extensionTokens: [],
    totp: {},
    recoveryCodes: [],
    loginChallenges: [],
    tourStates: {},
    identities: {},
    assets: [],
    templates: [],
  };
}

function seedDemo(state: MemoryState) {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const now = new Date().toISOString();
  state.firms.push({ id: DEMO_FIRM_ID, name: DEMO_FIRM_NAME });
  state.users.push(
    ...DEMO_ACCOUNTS.map((person) => ({
      ...person,
      firmId: DEMO_FIRM_ID,
      passwordHash,
      firmName: DEMO_FIRM_NAME,
      active: true,
      createdAt: now,
    })),
  );
  state.clients.push(
    ...seedClients.map((client) => ({ ...client, logoAssetId: DEMO_CLIENT_LOGOS[client.id] ?? null, firmId: DEMO_FIRM_ID })),
  );
  state.identities[DEMO_FIRM_ID] = { ...DEMO_IDENTITY };
  state.assets.push(...DEMO_ASSETS.map((item) => ({ ...item, firmId: DEMO_FIRM_ID })));
  state.templates.push(...DEMO_TEMPLATES.map((item) => ({ ...item, firmId: DEMO_FIRM_ID })));
  state.cases.push(...seedCases.map((matter) => ({ ...matter, firmId: DEMO_FIRM_ID })));
  state.deadlines.push(
    ...seedDeadlines.map((item) => ({
      id: item.id,
      caseId: item.matterId,
      title: item.title,
      dueDate: item.dueDate,
      kind: item.kind,
      materia: item.materia,
      source: item.source,
      done: item.done,
    })),
  );
  state.threads.push(
    ...seedConversations.map((thread) => ({
      ...thread,
      messages: [...thread.messages],
      firmId: DEMO_FIRM_ID,
      userId: "usr-elena",
    })),
  );
  state.agents.push(...defaultAgents.map((agent) => ({ ...agent })));
}

/** En modo memoria también se puede crear el admin desde ADMIN_EMAIL / ADMIN_PASSWORD / FIRM_NAME. */
function seedAdminFromEnv(state: MemoryState) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) return;
  if (state.users.some((user) => user.email === email)) return;
  const firmName = process.env.FIRM_NAME?.trim() || "Estudio";
  const firmId = "firm-principal";
  const now = new Date().toISOString();
  if (!state.firms.some((firm) => firm.id === firmId)) state.firms.push({ id: firmId, name: firmName });
  state.users.push({
    id: "usr-admin",
    firmId,
    email,
    name: process.env.ADMIN_NAME?.trim() || "Administrador",
    role: "admin",
    passwordHash: hashPassword(password),
    firmName,
    active: true,
    createdAt: now,
  });
  if (!state.agents.some((agent) => agent.firmId === firmId)) {
    state.agents.push(
      ...defaultAgents.map((agent) => ({
        ...agent,
        id: `${agent.id}-${firmId}`,
        firmId,
        createdAt: now,
        updatedAt: now,
      })),
    );
  }
}

function createState(): MemoryState {
  const state = emptyState();
  if (shouldSeedDemo()) seedDemo(state);
  seedAdminFromEnv(state);
  return state;
}

let state = createState();

export function resetMemoryStore() {
  state = createState();
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function strip<T extends { firmId: string }>(value: T): Omit<T, "firmId"> {
  const { firmId: _firmId, ...rest } = value;
  void _firmId;
  return rest;
}

function firmName(firmId: string) {
  return state.firms.find((firm) => firm.id === firmId)?.name ?? "";
}

function caseInFirm(firmId: string, caseId: string | null | undefined) {
  return Boolean(caseId && state.cases.some((matter) => matter.id === caseId && matter.firmId === firmId));
}

function templateView(template: DocTemplateRecord): DocTemplateView | null {
  const file = state.assets.find((item) => item.id === template.assetId && item.firmId === template.firmId);
  if (!file) return null;
  const { firmId: _firmId, ...rest } = template;
  void _firmId;
  return clone({ ...rest, fileName: file.originalName, format: file.format, size: file.size });
}

function canSee(scope: AccessScope, record: { firmId: string | null; ownerId: string | null }) {
  if (record.firmId !== scope.firmId) return false;
  if (scope.privileged) return true;
  return record.ownerId !== null && record.ownerId === scope.userId;
}

export const memoryStore: DataStore = {
  async countUsers() {
    return state.users.length;
  },
  async listFirmIds() {
    return state.firms.map((firm) => firm.id);
  },
  async getFirm(id) {
    return clone(state.firms.find((firm) => firm.id === id) ?? null);
  },
  async createFirm(firm) {
    if (!state.firms.some((item) => item.id === firm.id)) state.firms.push({ ...firm });
    return clone(firm);
  },
  async findUserByEmail(email) {
    return clone(state.users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase()) ?? null);
  },
  async findUserById(id) {
    return clone(state.users.find((user) => user.id === id) ?? null);
  },
  async listUsers(firmId) {
    return state.users
      .filter((user) => user.firmId === firmId)
      .map(({ passwordHash: _pw, ...rest }) => {
        void _pw;
        return clone({ ...rest, active: rest.active !== false });
      });
  },
  async createUser(user) {
    const normalizedEmail = user.email.trim().toLowerCase();
    if (state.users.some((item) => item.email.toLowerCase() === normalizedEmail)) {
      throw new Error("Ya existe un usuario con ese correo.");
    }
    const record: UserRecord = {
      ...user,
      email: normalizedEmail,
      firmName: firmName(user.firmId),
      active: user.active !== false,
      createdAt: user.createdAt ?? new Date().toISOString(),
    };
    state.users.push(record);
    return clone(record);
  },
  async updateUser(firmId, userId, patch) {
    const user = state.users.find((item) => item.id === userId && item.firmId === firmId);
    if (!user) return null;
    if (patch.name !== undefined) user.name = patch.name;
    if (patch.role !== undefined) user.role = patch.role;
    if (patch.active !== undefined) user.active = patch.active;
    return clone(user);
  },
  async updateUserPassword(userId, passwordHash) {
    const user = state.users.find((item) => item.id === userId);
    if (user) user.passwordHash = passwordHash;
  },
  async createSession(session) {
    state.sessions.push({ ...session });
  },
  async findSessionByTokenHash(tokenHash) {
    const session = state.sessions.find((item) => item.tokenHash === tokenHash);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      state.sessions = state.sessions.filter((item) => item.tokenHash !== tokenHash);
      return null;
    }
    const user = state.users.find((item) => item.id === session.userId);
    if (!user || user.active === false) return null;
    return { ...clone(session), user: clone(user) };
  },
  async deleteSessionByTokenHash(tokenHash) {
    state.sessions = state.sessions.filter((item) => item.tokenHash !== tokenHash);
  },
  async deleteUserSessions(userId, exceptTokenHash) {
    state.sessions = state.sessions.filter(
      (item) => item.userId !== userId || (exceptTokenHash !== undefined && item.tokenHash === exceptTokenHash),
    );
  },
  async pruneExpiredSessions() {
    const now = Date.now();
    const before = state.sessions.length;
    state.sessions = state.sessions.filter((item) => new Date(item.expiresAt).getTime() > now);
    return before - state.sessions.length;
  },

  async getUserTourState(userId) {
    return state.tourStates[userId] ?? {};
  },
  async setUserTourState(userId, tourState) {
    state.tourStates[userId] = tourState;
  },

  async updateUserProfile(userId, patch) {
    const user = state.users.find((item) => item.id === userId);
    if (!user) return null;
    user.name = patch.name;
    user.jobTitle = patch.jobTitle;
    return clone(user);
  },
  async updateUserEmail(userId, email) {
    const user = state.users.find((item) => item.id === userId);
    if (!user) return "not_found";
    const normalized = email.trim().toLowerCase();
    if (state.users.some((item) => item.id !== userId && item.email.toLowerCase() === normalized)) return "conflict";
    user.email = normalized;
    return "ok";
  },
  async getUserTotp(userId) {
    if (!state.users.some((item) => item.id === userId)) return null;
    return clone(
      state.totp[userId] ?? { secretEnc: null, enabledAt: null, lastStep: null, pendingSecretEnc: null, pendingCreatedAt: null },
    );
  },
  async setUserTotpPending(userId, pendingSecretEnc) {
    const current = state.totp[userId] ?? {
      secretEnc: null,
      enabledAt: null,
      lastStep: null,
      pendingSecretEnc: null,
      pendingCreatedAt: null,
    };
    state.totp[userId] = {
      ...current,
      pendingSecretEnc,
      pendingCreatedAt: pendingSecretEnc ? new Date().toISOString() : null,
    };
  },
  async enableUserTotp(userId, secretEnc, lastStep, codes) {
    const user = state.users.find((item) => item.id === userId);
    if (!user) return;
    state.totp[userId] = {
      secretEnc,
      enabledAt: new Date().toISOString(),
      lastStep,
      pendingSecretEnc: null,
      pendingCreatedAt: null,
    };
    user.twoFactorEnabled = true;
    await memoryStore.replaceRecoveryCodes(userId, codes);
  },
  async disableUserTotp(userId) {
    const user = state.users.find((item) => item.id === userId);
    if (user) user.twoFactorEnabled = false;
    delete state.totp[userId];
    state.recoveryCodes = state.recoveryCodes.filter((item) => item.userId !== userId);
    state.loginChallenges = state.loginChallenges.filter((item) => item.userId !== userId);
  },
  async claimTotpStep(userId, step) {
    const current = state.totp[userId];
    if (!current) return false;
    if (current.lastStep !== null && current.lastStep >= step) return false;
    current.lastStep = step;
    return true;
  },
  async replaceRecoveryCodes(userId, codes) {
    state.recoveryCodes = [
      ...state.recoveryCodes.filter((item) => item.userId !== userId),
      ...codes.map((code) => ({ id: code.id, userId, codeHash: code.codeHash, usedAt: null })),
    ];
  },
  async consumeRecoveryCode(userId, codeHash) {
    const code = state.recoveryCodes.find(
      (item) => item.userId === userId && item.codeHash === codeHash && item.usedAt === null,
    );
    if (!code) return false;
    code.usedAt = new Date().toISOString();
    return true;
  },
  async countRecoveryCodes(userId) {
    return state.recoveryCodes.filter((item) => item.userId === userId && item.usedAt === null).length;
  },
  async createLoginChallenge(challenge) {
    state.loginChallenges.push({ ...challenge });
  },
  async findLoginChallenge(tokenHash) {
    const now = Date.now();
    const found = state.loginChallenges.find(
      (item) => item.tokenHash === tokenHash && new Date(item.expiresAt).getTime() > now,
    );
    return found ? clone(found) : null;
  },
  async incrementLoginChallengeAttempts(id) {
    const found = state.loginChallenges.find((item) => item.id === id);
    if (!found) return Number.POSITIVE_INFINITY;
    found.attempts += 1;
    return found.attempts;
  },
  async deleteLoginChallenge(id) {
    state.loginChallenges = state.loginChallenges.filter((item) => item.id !== id);
  },
  async deleteUserLoginChallenges(userId) {
    const now = Date.now();
    state.loginChallenges = state.loginChallenges.filter(
      (item) => item.userId !== userId && new Date(item.expiresAt).getTime() > now,
    );
  },

  async listClients(firmId) {
    return clone(state.clients.filter((client) => client.firmId === firmId).map(strip));
  },
  async getClient(firmId, id) {
    const found = state.clients.find((client) => client.id === id && client.firmId === firmId);
    return found ? clone(strip(found)) : null;
  },
  async upsertClient(firmId, client) {
    const index = state.clients.findIndex((item) => item.id === client.id);
    if (index >= 0 && state.clients[index].firmId !== firmId) {
      throw new Error("El cliente pertenece a otro estudio.");
    }
    // El logo solo cambia con setClientLogo: un upsert conserva el existente.
    const next = { ...client, logoAssetId: index >= 0 ? (state.clients[index].logoAssetId ?? null) : null, firmId };
    if (index >= 0) state.clients[index] = next;
    else state.clients.unshift(next);
    return clone(strip(next));
  },
  async listCases(firmId) {
    return clone(state.cases.filter((matter) => matter.firmId === firmId).map(strip));
  },
  async getCase(firmId, id) {
    const found = state.cases.find((matter) => matter.id === id && matter.firmId === firmId);
    return found ? clone(strip(found)) : null;
  },
  async upsertCase(firmId, matter) {
    const index = state.cases.findIndex((item) => item.id === matter.id);
    if (index >= 0 && state.cases[index].firmId !== firmId) {
      throw new Error("El caso pertenece a otro estudio.");
    }
    const client = state.clients.find((item) => item.id === matter.clientId && item.firmId === firmId);
    const next = { ...matter, clientId: client ? matter.clientId : "", client: client?.name ?? "", firmId };
    if (index >= 0) state.cases[index] = next;
    else state.cases.unshift(next);
    return clone(strip(next));
  },

  async listDocuments(firmId, caseId) {
    const rows = state.documents.filter(
      (doc) => caseInFirm(firmId, doc.caseId) && (!caseId || doc.caseId === caseId),
    );
    return clone(rows);
  },
  async getDocument(firmId, id) {
    const doc = state.documents.find((item) => item.id === id);
    return doc && caseInFirm(firmId, doc.caseId) ? clone(doc) : null;
  },
  async createDocument(firmId, doc) {
    if (!caseInFirm(firmId, doc.caseId)) throw new Error("Caso no encontrado.");
    state.documents.unshift({ ...doc });
    return clone(doc);
  },
  async deleteDocument(firmId, id) {
    const index = state.documents.findIndex((item) => item.id === id && caseInFirm(firmId, item.caseId));
    if (index < 0) return null;
    const [removed] = state.documents.splice(index, 1);
    return clone(removed);
  },
  async listDeadlines(firmId, caseId) {
    const rows = state.deadlines.filter(
      (item) => caseInFirm(firmId, item.caseId) && (!caseId || item.caseId === caseId),
    );
    return clone(rows);
  },
  async upsertDeadline(firmId, deadline) {
    if (!caseInFirm(firmId, deadline.caseId)) throw new Error("Caso no encontrado.");
    const index = state.deadlines.findIndex((item) => item.id === deadline.id);
    if (index >= 0 && !caseInFirm(firmId, state.deadlines[index].caseId)) {
      throw new Error("El plazo pertenece a otro estudio.");
    }
    if (index >= 0) state.deadlines[index] = { ...deadline };
    else state.deadlines.unshift({ ...deadline });
    return clone(deadline);
  },
  async deleteDeadline(firmId, id) {
    const index = state.deadlines.findIndex((item) => item.id === id && caseInFirm(firmId, item.caseId));
    if (index < 0) return false;
    state.deadlines.splice(index, 1);
    return true;
  },
  async listNotes(firmId, caseId) {
    if (!caseInFirm(firmId, caseId)) return [];
    return clone(state.notes.filter((note) => note.caseId === caseId));
  },
  async createNote(firmId, note) {
    if (!caseInFirm(firmId, note.caseId)) throw new Error("Caso no encontrado.");
    state.notes.unshift({ ...note });
    return clone(note);
  },

  async listThreads(scope) {
    return clone(
      state.threads
        .filter((thread) => canSee(scope, { firmId: thread.firmId, ownerId: thread.userId }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  },
  async getThread(scope, id) {
    const thread = state.threads.find((item) => item.id === id);
    if (!thread || !canSee(scope, { firmId: thread.firmId, ownerId: thread.userId })) return null;
    return clone(thread);
  },
  async ensureThread(scope, input) {
    const existing = state.threads.find((item) => item.id === input.id);
    if (existing) {
      if (!canSee(scope, { firmId: existing.firmId, ownerId: existing.userId })) return null;
      existing.updatedAt = new Date().toISOString();
      return clone(existing);
    }
    const thread: ThreadRecord = {
      id: input.id,
      matterId: input.matterId ?? "",
      title: input.title || "Nueva conversación",
      updatedAt: new Date().toISOString(),
      status: "lista",
      messages: [],
      firmId: scope.firmId,
      userId: scope.userId,
    };
    state.threads.unshift(thread);
    return clone(thread);
  },
  async appendChatMessage(threadId, message: ChatMessage) {
    const thread = state.threads.find((item) => item.id === threadId);
    if (!thread) return;
    if (thread.messages.some((item) => item.id === message.id)) return;
    thread.messages.push(clone(message));
    thread.updatedAt = message.createdAt;
  },
  async updateChatMessageContent(threadId, messageId, content) {
    const thread = state.threads.find((item) => item.id === threadId);
    const message = thread?.messages.find((item) => item.id === messageId);
    if (!message) return false;
    message.content = content;
    return true;
  },

  async saveFindings(firmId, reviewId, caseId, findings) {
    state.findings = state.findings.filter((item) => !(item.firmId === firmId && item.reviewId === reviewId));
    state.findings.push(...findings.map((finding) => ({ ...clone(finding), firmId, reviewId, caseId })));
  },
  async updateFinding(firmId, reviewId, findingKey, patch) {
    const finding = state.findings.find(
      (item) => item.firmId === firmId && item.reviewId === reviewId && item.id === findingKey,
    );
    if (!finding) return false;
    if (patch.status) finding.status = patch.status;
    if (typeof patch.proposed === "string") finding.proposed = patch.proposed;
    return true;
  },
  async listFindings(firmId, reviewId) {
    return clone(
      state.findings
        .filter((item) => item.firmId === firmId && item.reviewId === reviewId)
        .map(({ firmId: _f, reviewId: _r, caseId: _c, ...finding }) => {
          void _f;
          void _r;
          void _c;
          return finding;
        }),
    );
  },

  async listAgents(firmId) {
    return clone(
      state.agents
        .filter((agent) => agent.firmId === firmId && !agent.archivedAt)
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    );
  },
  async getAgent(firmId, id) {
    return clone(state.agents.find((agent) => agent.id === id && agent.firmId === firmId) ?? null);
  },
  async upsertAgent(agent) {
    const index = state.agents.findIndex((item) => item.id === agent.id);
    if (index >= 0 && state.agents[index].firmId !== agent.firmId) {
      throw new Error("El agente pertenece a otro estudio.");
    }
    // Archivar va por archiveAgent: un upsert nunca cambia archived_at de un agente existente.
    const next = normalizeAgent({ ...agent, archivedAt: index >= 0 ? state.agents[index].archivedAt : null });
    if (index >= 0) state.agents[index] = next;
    else state.agents.unshift(next);
    return clone(next);
  },
  async archiveAgent(firmId, id, archivedAt) {
    const agent = state.agents.find((item) => item.id === id && item.firmId === firmId);
    if (!agent || agent.archivedAt) return false;
    agent.archivedAt = archivedAt;
    agent.enabled = false;
    agent.updatedAt = archivedAt;
    return true;
  },
  async listAgentSources(firmId, agentId) {
    return clone(
      state.agentSources
        .filter((item) => item.firmId === firmId && item.agentId === agentId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  },
  async replaceAgentSources(firmId, agentId, sources) {
    const agent = state.agents.find((item) => item.id === agentId && item.firmId === firmId);
    if (!agent) throw new Error("El agente pertenece a otro estudio.");
    state.agentSources = state.agentSources.filter((item) => !(item.firmId === firmId && item.agentId === agentId));
    state.agentSources.push(...sources.map((source) => ({ ...source, firmId, agentId })));
    return clone(sources.map((source) => ({ ...source, firmId, agentId })));
  },
  async listAgentRuns(firmId, agentId) {
    return clone(state.runs.filter((run) => run.firmId === firmId && (!agentId || run.agentId === agentId)));
  },
  async getAgentRun(firmId, id) {
    return clone(state.runs.find((run) => run.id === id && run.firmId === firmId) ?? null);
  },
  async upsertAgentRun(run) {
    const index = state.runs.findIndex((item) => item.id === run.id);
    if (index >= 0) state.runs[index] = { ...run };
    else state.runs.unshift({ ...run });
    return clone(run);
  },
  async countAgentRunsToday(firmId, agentId, day) {
    return state.runs.filter(
      (run) => run.firmId === firmId && run.agentId === agentId && limaDate(run.startedAt) === day,
    ).length;
  },
  async listAgentProposals(firmId, status) {
    return clone(state.proposals.filter((item) => item.firmId === firmId && (!status || item.status === status)));
  },
  async getAgentProposal(firmId, id) {
    return clone(state.proposals.find((item) => item.id === id && item.firmId === firmId) ?? null);
  },
  async upsertAgentProposal(proposal) {
    const index = state.proposals.findIndex((item) => item.id === proposal.id);
    if (index >= 0 && state.proposals[index].firmId !== proposal.firmId) {
      throw new Error("La propuesta pertenece a otro estudio.");
    }
    if (index >= 0) state.proposals[index] = { ...proposal };
    else state.proposals.unshift({ ...proposal });
    return clone(proposal);
  },
  async claimAgentProposal(firmId, id, next) {
    // Comprobación y cambio de estado síncronos: ningún await entre leer y escribir.
    const proposal = state.proposals.find((item) => item.id === id && item.firmId === firmId);
    if (!proposal || proposal.status !== "pending") return null;
    proposal.status = next.status;
    proposal.reviewedBy = next.reviewedBy;
    proposal.reviewedAt = next.reviewedAt;
    return clone(proposal);
  },
  async listAgentJobs(firmId) {
    return clone(state.jobs.filter((job) => job.firmId === firmId));
  },
  async upsertAgentJob(job) {
    const index = state.jobs.findIndex((item) => item.id === job.id);
    if (index >= 0) state.jobs[index] = { ...job };
    else state.jobs.unshift({ ...job });
    return clone(job);
  },

  async listMeetings(scope) {
    return clone(
      state.meetings
        .filter((item) => canSee(scope, { firmId: item.firmId, ownerId: item.createdBy }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  },
  async getMeeting(scope, id) {
    const meeting = state.meetings.find((item) => item.id === id);
    if (!meeting || !canSee(scope, { firmId: meeting.firmId, ownerId: meeting.createdBy })) return null;
    return clone(meeting);
  },
  async upsertMeeting(meeting) {
    const index = state.meetings.findIndex((item) => item.id === meeting.id);
    if (index >= 0 && state.meetings[index].firmId !== meeting.firmId) {
      throw new Error("La reunión pertenece a otro estudio.");
    }
    if (index >= 0) state.meetings[index] = { ...meeting };
    else state.meetings.unshift({ ...meeting });
    return clone(meeting);
  },

  async getFirmIdentity(firmId) {
    if (!state.firms.some((firm) => firm.id === firmId)) return null;
    return clone(state.identities[firmId] ?? { ...EMPTY_IDENTITY });
  },
  async saveFirmIdentity(firmId, patch) {
    const current = state.identities[firmId] ?? { ...EMPTY_IDENTITY };
    const next: FirmIdentity = { ...current, ...patch, updatedAt: new Date().toISOString() };
    state.identities[firmId] = next;
    return clone(next);
  },
  async setFirmLogo(firmId, assetId) {
    const current = state.identities[firmId] ?? { ...EMPTY_IDENTITY };
    const previous = current.logoAssetId;
    state.identities[firmId] = { ...current, logoAssetId: assetId, updatedAt: new Date().toISOString() };
    return { previous };
  },
  async createAsset(asset) {
    state.assets.unshift({ ...asset });
    return clone(asset);
  },
  async getAsset(firmId, id) {
    return clone(state.assets.find((item) => item.id === id && item.firmId === firmId) ?? null);
  },
  async deleteAsset(firmId, id) {
    const index = state.assets.findIndex((item) => item.id === id && item.firmId === firmId);
    if (index < 0) return null;
    const [removed] = state.assets.splice(index, 1);
    const identity = state.identities[firmId];
    if (identity?.logoAssetId === id) identity.logoAssetId = null;
    for (const client of state.clients) {
      if (client.firmId === firmId && client.logoAssetId === id) client.logoAssetId = null;
    }
    return clone(removed);
  },
  async setClientLogo(firmId, clientId, assetId) {
    const client = state.clients.find((item) => item.id === clientId && item.firmId === firmId);
    if (!client) return null;
    const previous = client.logoAssetId ?? null;
    client.logoAssetId = assetId;
    return { previous };
  },
  async listTemplates(firmId) {
    return state.templates
      .filter((item) => item.firmId === firmId)
      .sort((a, b) => a.name.localeCompare(b.name, "es"))
      .map(templateView)
      .filter((item): item is DocTemplateView => item !== null);
  },
  async getTemplate(firmId, id) {
    const found = state.templates.find((item) => item.id === id && item.firmId === firmId);
    return found ? templateView(found) : null;
  },
  async createTemplate(template) {
    if (state.templates.some((item) => item.id === template.id)) throw new Error("La plantilla ya existe.");
    if (template.clientId && !state.clients.some((item) => item.id === template.clientId && item.firmId === template.firmId)) {
      throw new Error("Cliente no encontrado.");
    }
    if (template.isDefault) {
      for (const item of state.templates) {
        if (item.firmId === template.firmId && item.kind === template.kind && item.clientId === template.clientId) item.isDefault = false;
      }
    }
    state.templates.unshift({ ...template });
    const view = templateView(template);
    if (!view) throw new Error("Archivo de la plantilla no encontrado.");
    return view;
  },
  async updateTemplate(firmId, id, patch) {
    const found = state.templates.find((item) => item.id === id && item.firmId === firmId);
    if (!found) return null;
    if (patch.clientId && !state.clients.some((item) => item.id === patch.clientId && item.firmId === firmId)) {
      throw new Error("Cliente no encontrado.");
    }
    if (patch.assetId && !state.assets.some((item) => item.id === patch.assetId && item.firmId === firmId)) {
      throw new Error("Archivo no encontrado.");
    }
    const regrouped =
      (patch.kind !== undefined && patch.kind !== found.kind) ||
      (patch.clientId !== undefined && patch.clientId !== found.clientId);
    Object.assign(found, Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)));
    if (regrouped) found.isDefault = false;
    found.updatedAt = new Date().toISOString();
    return templateView(found);
  },
  async setDefaultTemplate(firmId, id, isDefault) {
    const found = state.templates.find((item) => item.id === id && item.firmId === firmId);
    if (!found) return null;
    if (isDefault) {
      for (const item of state.templates) {
        if (item.firmId === firmId && item.kind === found.kind && item.clientId === found.clientId) item.isDefault = false;
      }
    }
    found.isDefault = isDefault;
    found.updatedAt = new Date().toISOString();
    return templateView(found);
  },
  async deleteTemplate(firmId, id) {
    const index = state.templates.findIndex((item) => item.id === id && item.firmId === firmId);
    if (index < 0) return null;
    const view = templateView(state.templates[index]);
    state.templates.splice(index, 1);
    return view;
  },

  async listExtensionTokens(userId) {
    return clone(state.extensionTokens.filter((item) => item.userId === userId));
  },
  async createExtensionToken(token) {
    state.extensionTokens.unshift({ ...token });
    return clone(token);
  },
  async findExtensionTokenByHash(tokenHash) {
    return clone(state.extensionTokens.find((item) => item.tokenHash === tokenHash) ?? null);
  },
  async revokeExtensionToken(id, userId) {
    const token = state.extensionTokens.find((item) => item.id === id && item.userId === userId);
    if (!token || token.revokedAt) return false;
    token.revokedAt = new Date().toISOString();
    return true;
  },
  async revokeAllUserExtensionTokens(userId) {
    const now = new Date().toISOString();
    for (const token of state.extensionTokens) {
      if (token.userId === userId && !token.revokedAt) token.revokedAt = now;
    }
  },
  async touchExtensionToken(id) {
    const token = state.extensionTokens.find((item) => item.id === id);
    if (token) token.lastUsedAt = new Date().toISOString();
  },
};

export function memoryRoleLabel(role: RoleId) {
  return ROLE_LABELS[role];
}

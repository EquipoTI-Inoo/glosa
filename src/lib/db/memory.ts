import { clients as seedClients } from "@/lib/data/clients";
import { matters as seedCases } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import { seedDeadlines } from "@/lib/data/deadlines";
import { hashPassword } from "@/lib/auth/password";
import { ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import type { CaseDocument, ChatMessage, Client, Conversation, Finding, Matter } from "@/lib/types";
import { defaultAgents } from "@/lib/agents/defaults";
import type { AgentJobRecord, AgentProposalRecord, AgentRecord, AgentRunRecord } from "@/lib/agents/types";
import type { ExtensionTokenRecord, MeetingRecord } from "@/lib/meetings/types";
import type {
  CaseDeadlineRecord,
  CaseNoteRecord,
  DataStore,
  SessionRecord,
  UserRecord,
} from "@/lib/db/types";

export const DEMO_PASSWORD = "LexiaDemo2026!";
export const DEMO_FIRM_ID = "firm-vargas";
export const DEMO_FIRM_NAME = "Vargas & Asociados";

type MemoryState = {
  users: UserRecord[];
  sessions: SessionRecord[];
  clients: Client[];
  cases: Matter[];
  documents: CaseDocument[];
  deadlines: CaseDeadlineRecord[];
  notes: CaseNoteRecord[];
  threads: Conversation[];
  findings: Finding[];
  agents: AgentRecord[];
  runs: AgentRunRecord[];
  proposals: AgentProposalRecord[];
  jobs: AgentJobRecord[];
  meetings: MeetingRecord[];
  extensionTokens: ExtensionTokenRecord[];
};

function seedUsers(): UserRecord[] {
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const people: Array<{ id: string; email: string; name: string; role: RoleId }> = [
    { id: "usr-elena", email: "elena.vargas@estudio.pe", name: "Elena Vargas", role: "socio" },
    { id: "usr-mateo", email: "mateo.rios@estudio.pe", name: "Mateo Ríos", role: "abogado" },
    { id: "usr-lucia", email: "lucia.paredes@estudio.pe", name: "Lucía Paredes", role: "practicante" },
  ];
  return people.map((person) => ({
    ...person,
    firmId: DEMO_FIRM_ID,
    passwordHash,
    firmName: DEMO_FIRM_NAME,
  }));
}

function createState(): MemoryState {
  return {
    users: seedUsers(),
    sessions: [],
    clients: seedClients.map((client) => ({ ...client })),
    cases: seedCases.map((matter) => ({ ...matter })),
    documents: [],
    deadlines: seedDeadlines.map((item) => ({
      id: item.id,
      caseId: item.matterId,
      title: item.title,
      dueDate: item.dueDate,
      kind: item.kind,
      materia: item.materia,
      source: item.source,
      done: item.done,
    })),
    notes: [],
    threads: seedConversations.map((thread) => ({ ...thread, messages: [...thread.messages] })),
    findings: [],
    agents: defaultAgents.map((agent) => ({ ...agent })),
    runs: [],
    proposals: [],
    jobs: [],
    meetings: [],
    extensionTokens: [],
  };
}

let state = createState();

export function resetMemoryStore() {
  state = createState();
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export const memoryStore: DataStore = {
  async countUsers() {
    return state.users.length;
  },
  async findUserByEmail(email) {
    return clone(state.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null);
  },
  async findUserById(id) {
    return clone(state.users.find((user) => user.id === id) ?? null);
  },
  async createUser(user) {
    const record: UserRecord = { ...user, firmName: DEMO_FIRM_NAME };
    state.users.push(record);
    return clone(record);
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
    if (!user) return null;
    return { ...clone(session), user: clone(user) };
  },
  async deleteSessionByTokenHash(tokenHash) {
    state.sessions = state.sessions.filter((item) => item.tokenHash !== tokenHash);
  },
  async listClients() {
    return clone(state.clients);
  },
  async getClient(id) {
    return clone(state.clients.find((client) => client.id === id) ?? null);
  },
  async upsertClient(client) {
    const index = state.clients.findIndex((item) => item.id === client.id);
    if (index >= 0) state.clients[index] = { ...client };
    else state.clients.unshift({ ...client });
    return clone(client);
  },
  async listCases() {
    return clone(state.cases);
  },
  async getCase(id) {
    return clone(state.cases.find((matter) => matter.id === id) ?? null);
  },
  async upsertCase(matter) {
    const client = state.clients.find((item) => item.id === matter.clientId);
    const next = { ...matter, client: client?.name ?? matter.client };
    const index = state.cases.findIndex((item) => item.id === matter.id);
    if (index >= 0) state.cases[index] = next;
    else state.cases.unshift(next);
    return clone(next);
  },
  async listDocuments(caseId) {
    const rows = caseId ? state.documents.filter((doc) => doc.caseId === caseId) : state.documents;
    return clone(rows);
  },
  async getDocument(id) {
    return clone(state.documents.find((doc) => doc.id === id) ?? null);
  },
  async createDocument(doc) {
    state.documents.unshift({ ...doc });
    return clone(doc);
  },
  async listDeadlines(caseId) {
    const rows = caseId ? state.deadlines.filter((item) => item.caseId === caseId) : state.deadlines;
    return clone(rows);
  },
  async upsertDeadline(deadline) {
    const index = state.deadlines.findIndex((item) => item.id === deadline.id);
    if (index >= 0) state.deadlines[index] = { ...deadline };
    else state.deadlines.unshift({ ...deadline });
    return clone(deadline);
  },
  async listNotes(caseId) {
    return clone(state.notes.filter((note) => note.caseId === caseId));
  },
  async createNote(note) {
    state.notes.unshift({ ...note });
    return clone(note);
  },
  async listThreads() {
    return clone(state.threads);
  },
  async upsertThread(thread) {
    const index = state.threads.findIndex((item) => item.id === thread.id);
    if (index >= 0) state.threads[index] = clone(thread);
    else state.threads.unshift(clone(thread));
    return clone(thread);
  },
  async appendChatMessage(threadId, message: ChatMessage) {
    const thread = state.threads.find((item) => item.id === threadId);
    if (!thread) return;
    thread.messages.push(clone(message));
    thread.updatedAt = message.createdAt;
  },
  async updateChatMessage(threadId, message: ChatMessage) {
    const thread = state.threads.find((item) => item.id === threadId);
    if (!thread) return;
    thread.messages = thread.messages.map((item) => (item.id === message.id ? clone(message) : item));
  },
  async saveFindings(_caseId, findings) {
    state.findings = clone(findings);
  },
  async listAgents() {
    return clone(state.agents);
  },
  async getAgent(id) {
    return clone(state.agents.find((agent) => agent.id === id) ?? null);
  },
  async upsertAgent(agent) {
    const index = state.agents.findIndex((item) => item.id === agent.id);
    if (index >= 0) state.agents[index] = { ...agent };
    else state.agents.unshift({ ...agent });
    return clone(agent);
  },
  async listAgentRuns(agentId) {
    const rows = agentId ? state.runs.filter((run) => run.agentId === agentId) : state.runs;
    return clone(rows);
  },
  async getAgentRun(id) {
    return clone(state.runs.find((run) => run.id === id) ?? null);
  },
  async upsertAgentRun(run) {
    const index = state.runs.findIndex((item) => item.id === run.id);
    if (index >= 0) state.runs[index] = { ...run };
    else state.runs.unshift({ ...run });
    return clone(run);
  },
  async countAgentRunsToday(agentId, day) {
    return state.runs.filter((run) => run.agentId === agentId && run.startedAt.slice(0, 10) === day).length;
  },
  async listAgentProposals(status) {
    const rows = status ? state.proposals.filter((item) => item.status === status) : state.proposals;
    return clone(rows);
  },
  async getAgentProposal(id) {
    return clone(state.proposals.find((item) => item.id === id) ?? null);
  },
  async upsertAgentProposal(proposal) {
    const index = state.proposals.findIndex((item) => item.id === proposal.id);
    if (index >= 0) state.proposals[index] = { ...proposal };
    else state.proposals.unshift({ ...proposal });
    return clone(proposal);
  },
  async listAgentJobs() {
    return clone(state.jobs);
  },
  async upsertAgentJob(job) {
    const index = state.jobs.findIndex((item) => item.id === job.id);
    if (index >= 0) state.jobs[index] = { ...job };
    else state.jobs.unshift({ ...job });
    return clone(job);
  },
  async listMeetings() {
    return clone(state.meetings);
  },
  async getMeeting(id) {
    return clone(state.meetings.find((item) => item.id === id) ?? null);
  },
  async upsertMeeting(meeting) {
    const index = state.meetings.findIndex((item) => item.id === meeting.id);
    if (index >= 0) state.meetings[index] = { ...meeting };
    else state.meetings.unshift({ ...meeting });
    return clone(meeting);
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
  async touchExtensionToken(id) {
    const token = state.extensionTokens.find((item) => item.id === id);
    if (token) token.lastUsedAt = new Date().toISOString();
  },
};

export function memoryRoleLabel(role: RoleId) {
  return ROLE_LABELS[role];
}

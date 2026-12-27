import { clients as seedClients } from "@/lib/data/clients";
import { matters as seedCases } from "@/lib/data/matters";
import { seedConversations } from "@/lib/data/seed-conversations";
import { seedDeadlines } from "@/lib/data/deadlines";
import { hashPassword } from "@/lib/auth/password";
import { ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import type { CaseDocument, ChatMessage, Client, Conversation, Finding, Matter } from "@/lib/types";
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
};

export function memoryRoleLabel(role: RoleId) {
  return ROLE_LABELS[role];
}

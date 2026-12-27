import type { CaseDocument, ChatMessage, Client, Conversation, Finding, Matter } from "@/lib/types";
import type { RoleId } from "@/lib/auth/session";
import type {
  AgentJobRecord,
  AgentProposalRecord,
  AgentRecord,
  AgentRunRecord,
} from "@/lib/agents/types";
import type { ExtensionTokenRecord, MeetingRecord } from "@/lib/meetings/types";

export type FirmRecord = {
  id: string;
  name: string;
};

export type UserRecord = {
  id: string;
  firmId: string;
  email: string;
  name: string;
  role: RoleId;
  passwordHash: string;
  firmName: string;
};

export type SessionRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
};

export type CaseDeadlineRecord = {
  id: string;
  caseId: string;
  title: string;
  dueDate: string;
  kind: string;
  materia: string;
  source: string;
  done: boolean;
};

export type CaseNoteRecord = {
  id: string;
  caseId: string;
  authorId: string | null;
  body: string;
  createdAt: string;
};

export type DataStore = {
  countUsers(): Promise<number>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(user: Omit<UserRecord, "firmName">): Promise<UserRecord>;
  createSession(session: SessionRecord): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<(SessionRecord & { user: UserRecord }) | null>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  listClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | null>;
  upsertClient(client: Client): Promise<Client>;
  listCases(): Promise<Matter[]>;
  getCase(id: string): Promise<Matter | null>;
  upsertCase(matter: Matter): Promise<Matter>;
  listDocuments(caseId?: string): Promise<CaseDocument[]>;
  getDocument(id: string): Promise<CaseDocument | null>;
  createDocument(doc: CaseDocument): Promise<CaseDocument>;
  listDeadlines(caseId?: string): Promise<CaseDeadlineRecord[]>;
  upsertDeadline(deadline: CaseDeadlineRecord): Promise<CaseDeadlineRecord>;
  listNotes(caseId: string): Promise<CaseNoteRecord[]>;
  createNote(note: CaseNoteRecord): Promise<CaseNoteRecord>;
  listThreads(): Promise<Conversation[]>;
  upsertThread(thread: Conversation): Promise<Conversation>;
  appendChatMessage(threadId: string, message: ChatMessage): Promise<void>;
  updateChatMessage(threadId: string, message: ChatMessage): Promise<void>;
  saveFindings(caseId: string | null, findings: Finding[]): Promise<void>;
  listAgents(): Promise<AgentRecord[]>;
  getAgent(id: string): Promise<AgentRecord | null>;
  upsertAgent(agent: AgentRecord): Promise<AgentRecord>;
  listAgentRuns(agentId?: string): Promise<AgentRunRecord[]>;
  getAgentRun(id: string): Promise<AgentRunRecord | null>;
  upsertAgentRun(run: AgentRunRecord): Promise<AgentRunRecord>;
  countAgentRunsToday(agentId: string, day: string): Promise<number>;
  listAgentProposals(status?: string): Promise<AgentProposalRecord[]>;
  getAgentProposal(id: string): Promise<AgentProposalRecord | null>;
  upsertAgentProposal(proposal: AgentProposalRecord): Promise<AgentProposalRecord>;
  listAgentJobs(): Promise<AgentJobRecord[]>;
  upsertAgentJob(job: AgentJobRecord): Promise<AgentJobRecord>;
  listMeetings(): Promise<MeetingRecord[]>;
  getMeeting(id: string): Promise<MeetingRecord | null>;
  upsertMeeting(meeting: MeetingRecord): Promise<MeetingRecord>;
  listExtensionTokens(userId: string): Promise<ExtensionTokenRecord[]>;
  createExtensionToken(token: ExtensionTokenRecord): Promise<ExtensionTokenRecord>;
  findExtensionTokenByHash(tokenHash: string): Promise<ExtensionTokenRecord | null>;
  revokeExtensionToken(id: string, userId: string): Promise<boolean>;
  touchExtensionToken(id: string): Promise<void>;
};

import type { CaseDocument, ChatMessage, Client, Conversation, Finding, Matter } from "@/lib/types";
import type { RoleId } from "@/lib/auth/session";
import type {
  AgentJobRecord,
  AgentProposalRecord,
  AgentProposalStatus,
  AgentRecord,
  AgentRunRecord,
  AgentSourceRecord,
} from "@/lib/agents/types";
import type { ExtensionTokenRecord, MeetingRecord } from "@/lib/meetings/types";
import type {
  BrandAssetRecord,
  DocTemplateRecord,
  DocTemplateView,
  FirmIdentity,
  FirmIdentityPatch,
} from "@/lib/identidad/types";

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
  active?: boolean;
  createdAt?: string;
  /** Cargo visible en el perfil (no es el rol de permisos). */
  jobTitle?: string | null;
  /** Verificación en dos pasos activa (el secreto nunca viaja en este registro). */
  twoFactorEnabled?: boolean;
};

export type PublicUserRecord = Omit<UserRecord, "passwordHash">;

export type UserPatch = {
  name?: string;
  role?: RoleId;
  active?: boolean;
};

export type SessionRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
};

/** Estado TOTP del usuario. Los secretos van cifrados (AES-256-GCM). */
export type UserTotpState = {
  secretEnc: string | null;
  enabledAt: string | null;
  lastStep: number | null;
  pendingSecretEnc: string | null;
  pendingCreatedAt: string | null;
};

export type RecoveryCodeRecord = {
  id: string;
  codeHash: string;
};

export type LoginChallengeRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  attempts: number;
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

/**
 * Quién consulta. Todo acceso a datos va acotado al estudio (`firmId`).
 * `privileged` (admin/socio) puede ver hilos y reuniones de otros usuarios del
 * mismo estudio; el resto solo los suyos.
 */
export type AccessScope = {
  firmId: string;
  userId: string;
  privileged: boolean;
};

export type ThreadRecord = Conversation & {
  firmId: string | null;
  userId: string | null;
};

export type ReviewFindingPatch = {
  status?: Finding["status"];
  proposed?: string;
};

export type DataStore = {
  // Usuarios, estudios y sesiones
  countUsers(): Promise<number>;
  listFirmIds(): Promise<string[]>;
  getFirm(id: string): Promise<FirmRecord | null>;
  createFirm(firm: FirmRecord): Promise<FirmRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  listUsers(firmId: string): Promise<PublicUserRecord[]>;
  createUser(user: Omit<UserRecord, "firmName">): Promise<UserRecord>;
  updateUser(firmId: string, userId: string, patch: UserPatch): Promise<UserRecord | null>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  createSession(session: SessionRecord): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<(SessionRecord & { user: UserRecord }) | null>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  deleteUserSessions(userId: string, exceptTokenHash?: string): Promise<void>;
  pruneExpiredSessions(): Promise<number>;

  // Perfil propio y verificación en dos pasos
  /** Nombre y cargo del propio usuario. Nunca toca rol ni estado. */
  updateUserProfile(userId: string, patch: { name: string; jobTitle: string | null }): Promise<UserRecord | null>;
  /** Cambia el correo (ya normalizado). Devuelve "conflict" si otro usuario lo usa (sin distinguir mayúsculas). */
  updateUserEmail(userId: string, email: string): Promise<"ok" | "conflict" | "not_found">;
  getUserTotp(userId: string): Promise<UserTotpState | null>;
  /** Guarda (o borra con null) el secreto pendiente de confirmar. */
  setUserTotpPending(userId: string, pendingSecretEnc: string | null): Promise<void>;
  /** Activa el TOTP con el secreto confirmado y reemplaza los códigos de recuperación. */
  enableUserTotp(userId: string, secretEnc: string, lastStep: number, codes: RecoveryCodeRecord[]): Promise<void>;
  /** Desactiva el TOTP y borra secreto, pendiente y códigos de recuperación. */
  disableUserTotp(userId: string): Promise<void>;

  // Recorridos guiados de Alexia (JSON por usuario)
  getUserTourState(userId: string): Promise<unknown>;
  setUserTourState(userId: string, state: unknown): Promise<void>;
  /** Anti-replay: registra el paso solo si es posterior al último aceptado. Devuelve false si ya se usó. */
  claimTotpStep(userId: string, step: number): Promise<boolean>;
  replaceRecoveryCodes(userId: string, codes: RecoveryCodeRecord[]): Promise<void>;
  /** Marca como usado un código vigente. Devuelve false si no existe o ya se usó. */
  consumeRecoveryCode(userId: string, codeHash: string): Promise<boolean>;
  countRecoveryCodes(userId: string): Promise<number>;
  createLoginChallenge(challenge: LoginChallengeRecord): Promise<void>;
  /** Solo desafíos vigentes. */
  findLoginChallenge(tokenHash: string): Promise<LoginChallengeRecord | null>;
  /** Suma un intento y devuelve el total. */
  incrementLoginChallengeAttempts(id: string): Promise<number>;
  deleteLoginChallenge(id: string): Promise<void>;
  /** Borra los desafíos del usuario y los vencidos de cualquiera. */
  deleteUserLoginChallenges(userId: string): Promise<void>;

  // Clientes y casos
  listClients(firmId: string): Promise<Client[]>;
  getClient(firmId: string, id: string): Promise<Client | null>;
  upsertClient(firmId: string, client: Client): Promise<Client>;
  listCases(firmId: string): Promise<Matter[]>;
  getCase(firmId: string, id: string): Promise<Matter | null>;
  upsertCase(firmId: string, matter: Matter): Promise<Matter>;

  // Documentos, plazos y notas (acotados vía el caso)
  listDocuments(firmId: string, caseId?: string): Promise<CaseDocument[]>;
  getDocument(firmId: string, id: string): Promise<CaseDocument | null>;
  createDocument(firmId: string, doc: CaseDocument): Promise<CaseDocument>;
  deleteDocument(firmId: string, id: string): Promise<CaseDocument | null>;
  listDeadlines(firmId: string, caseId?: string): Promise<CaseDeadlineRecord[]>;
  upsertDeadline(firmId: string, deadline: CaseDeadlineRecord): Promise<CaseDeadlineRecord>;
  deleteDeadline(firmId: string, id: string): Promise<boolean>;
  listNotes(firmId: string, caseId: string): Promise<CaseNoteRecord[]>;
  createNote(firmId: string, note: CaseNoteRecord): Promise<CaseNoteRecord>;

  // Chat
  listThreads(scope: AccessScope): Promise<ThreadRecord[]>;
  getThread(scope: AccessScope, id: string): Promise<ThreadRecord | null>;
  /**
   * Crea el hilo si no existe. Si existe y pertenece al usuario, solo actualiza
   * `updatedAt` (no borra mensajes ni cambia el título). Devuelve null si el id
   * ya pertenece a otro estudio o a otro usuario.
   */
  ensureThread(
    scope: AccessScope,
    thread: { id: string; matterId: string | null; title: string },
  ): Promise<ThreadRecord | null>;
  appendChatMessage(threadId: string, message: ChatMessage): Promise<void>;
  /** Cambia solo el contenido de un mensaje existente. Devuelve false si no existe. */
  updateChatMessageContent(threadId: string, messageId: string, content: string): Promise<boolean>;

  // Revisor
  saveFindings(firmId: string, reviewId: string, caseId: string | null, findings: Finding[]): Promise<void>;
  updateFinding(firmId: string, reviewId: string, findingKey: string, patch: ReviewFindingPatch): Promise<boolean>;
  listFindings(firmId: string, reviewId: string): Promise<Finding[]>;

  // Agentes
  /** Agentes del estudio sin los archivados. */
  listAgents(firmId: string): Promise<AgentRecord[]>;
  /** Incluye archivados (con `archivedAt`): quien llama decide si los trata como inexistentes. */
  getAgent(firmId: string, id: string): Promise<AgentRecord | null>;
  upsertAgent(agent: AgentRecord): Promise<AgentRecord>;
  /** Marca archived_at; conserva runs, propuestas y fuentes. Devuelve false si no existía o ya estaba archivado. */
  archiveAgent(firmId: string, id: string, archivedAt: string): Promise<boolean>;
  listAgentSources(firmId: string, agentId: string): Promise<AgentSourceRecord[]>;
  /** Reemplaza todas las fuentes del agente por `sources` (sincronización del estudio). */
  replaceAgentSources(firmId: string, agentId: string, sources: AgentSourceRecord[]): Promise<AgentSourceRecord[]>;
  listAgentRuns(firmId: string, agentId?: string): Promise<AgentRunRecord[]>;
  getAgentRun(firmId: string, id: string): Promise<AgentRunRecord | null>;
  upsertAgentRun(run: AgentRunRecord): Promise<AgentRunRecord>;
  countAgentRunsToday(firmId: string, agentId: string, day: string): Promise<number>;
  listAgentProposals(firmId: string, status?: string): Promise<AgentProposalRecord[]>;
  getAgentProposal(firmId: string, id: string): Promise<AgentProposalRecord | null>;
  upsertAgentProposal(proposal: AgentProposalRecord): Promise<AgentProposalRecord>;
  /**
   * Reclama atómicamente una propuesta pendiente y la pasa a `next`.
   * Devuelve null si no existe o ya no estaba en `pending`.
   */
  claimAgentProposal(
    firmId: string,
    id: string,
    next: { status: AgentProposalStatus; reviewedBy: string | null; reviewedAt: string },
  ): Promise<AgentProposalRecord | null>;
  listAgentJobs(firmId: string): Promise<AgentJobRecord[]>;
  upsertAgentJob(job: AgentJobRecord): Promise<AgentJobRecord>;

  // Reuniones
  listMeetings(scope: AccessScope): Promise<MeetingRecord[]>;
  getMeeting(scope: AccessScope, id: string): Promise<MeetingRecord | null>;
  /** Inserta o actualiza; nunca pisa una reunión de otro estudio. */
  upsertMeeting(meeting: MeetingRecord): Promise<MeetingRecord>;

  // Identidad del estudio, logos y plantillas (todo acotado por firmId)
  getFirmIdentity(firmId: string): Promise<FirmIdentity | null>;
  saveFirmIdentity(firmId: string, patch: FirmIdentityPatch, userId: string | null): Promise<FirmIdentity>;
  /** Cambia el logo del estudio y devuelve el id del logo anterior (para borrarlo). */
  setFirmLogo(firmId: string, assetId: string | null): Promise<{ previous: string | null }>;
  createAsset(asset: BrandAssetRecord): Promise<BrandAssetRecord>;
  getAsset(firmId: string, id: string): Promise<BrandAssetRecord | null>;
  /** Borra el registro y lo devuelve (quien llama borra el archivo del disco). */
  deleteAsset(firmId: string, id: string): Promise<BrandAssetRecord | null>;
  /** Cambia el logo de un cliente del estudio. null si el cliente no existe en el estudio. */
  setClientLogo(firmId: string, clientId: string, assetId: string | null): Promise<{ previous: string | null } | null>;
  listTemplates(firmId: string): Promise<DocTemplateView[]>;
  getTemplate(firmId: string, id: string): Promise<DocTemplateView | null>;
  createTemplate(template: DocTemplateRecord): Promise<DocTemplateView>;
  /** Actualiza nombre, tipo, cliente o archivo. null si no existe en el estudio. */
  updateTemplate(
    firmId: string,
    id: string,
    patch: Partial<Pick<DocTemplateRecord, "name" | "kind" | "clientId" | "assetId">>,
  ): Promise<DocTemplateView | null>;
  /** Marca (o desmarca) como predeterminada; desmarca las demás del mismo tipo y cliente. */
  setDefaultTemplate(firmId: string, id: string, isDefault: boolean): Promise<DocTemplateView | null>;
  deleteTemplate(firmId: string, id: string): Promise<DocTemplateView | null>;

  // Tokens de la extensión
  listExtensionTokens(userId: string): Promise<ExtensionTokenRecord[]>;
  createExtensionToken(token: ExtensionTokenRecord): Promise<ExtensionTokenRecord>;
  findExtensionTokenByHash(tokenHash: string): Promise<ExtensionTokenRecord | null>;
  revokeExtensionToken(id: string, userId: string): Promise<boolean>;
  revokeAllUserExtensionTokens(userId: string): Promise<void>;
  touchExtensionToken(id: string): Promise<void>;
};

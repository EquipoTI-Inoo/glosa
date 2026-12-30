import { Pool, types as pgTypes, type QueryResultRow } from "pg";
import { ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import { limaDate } from "@/lib/time";
import type { CaseDocument, ChatMessage, Client, Finding, FindingAction, Matter, RepresentedParty } from "@/lib/types";
import type {
  AgentJobRecord,
  AgentProposalRecord,
  AgentRecord,
  AgentRunRecord,
  AgentSourceRecord,
} from "@/lib/agents/types";
import { normalizeAgent } from "@/lib/agents/studio";
import type { ExtensionTokenRecord, MeetingRecord } from "@/lib/meetings/types";
import type { Agreement } from "@/lib/modules/types";
import {
  EMPTY_IDENTITY,
  TEMPLATE_KIND_VALUES,
  type AssetFormat,
  type BrandAssetRecord,
  type DocTemplateRecord,
  type DocTemplateView,
  type FirmIdentity,
  type TemplateKind,
} from "@/lib/identidad/types";
import type {
  AccessScope,
  CaseDeadlineRecord,
  CaseNoteRecord,
  DataStore,
  LoginChallengeRecord,
  PublicUserRecord,
  RecoveryCodeRecord,
  SessionRecord,
  ThreadRecord,
  UserPatch,
  UserRecord,
} from "@/lib/db/types";

// OID 1082 = PostgreSQL DATE. Devolver cadena YYYY-MM-DD evita desfases por la zona horaria local del servidor.
pgTypes.setTypeParser(1082, (value: string) => value);

function formatPgDate(value: unknown): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return limaDate();
}

let pool: Pool | null = null;

function getPool() {
  if (!pool) {
    const ssl = process.env.DATABASE_SSL?.trim().toLowerCase() === "true";
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX) || 10,
      ssl: ssl ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
    });
  }
  return pool;
}

function asRole(value: string): RoleId {
  if (value === "admin" || value === "socio" || value === "abogado" || value === "practicante") return value;
  return "abogado";
}

function asParty(value: string): RepresentedParty {
  const allowed: RepresentedParty[] = [
    "Demandante",
    "Demandado",
    "Tercero",
    "Denunciante",
    "Denunciado",
    "Asesorado",
    "Otra",
  ];
  return allowed.includes(value as RepresentedParty) ? (value as RepresentedParty) : "Asesorado";
}

function mapUser(row: QueryResultRow): UserRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    email: row.email,
    name: row.name,
    role: asRole(row.role),
    passwordHash: row.password_hash,
    firmName: row.firm_name,
    active: row.active !== false,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    jobTitle: typeof row.job_title === "string" ? row.job_title : null,
    twoFactorEnabled: Boolean(row.totp_enabled_at && row.totp_secret_enc),
  };
}

function iso(value: unknown) {
  return value ? new Date(value as string).toISOString() : null;
}

async function insertRecoveryCodes(
  client: { query: (text: string, values?: unknown[]) => Promise<unknown> },
  userId: string,
  codes: RecoveryCodeRecord[],
) {
  await client.query("DELETE FROM user_recovery_codes WHERE user_id = $1", [userId]);
  for (const code of codes) {
    await client.query("INSERT INTO user_recovery_codes (id, user_id, code_hash) VALUES ($1, $2, $3)", [
      code.id,
      userId,
      code.codeHash,
    ]);
  }
}

function mapPublicUser(row: QueryResultRow): PublicUserRecord {
  const { passwordHash: _pw, ...rest } = mapUser(row);
  void _pw;
  return rest;
}

function mapClient(row: QueryResultRow): Client {
  return {
    id: row.id,
    name: row.name,
    taxId: row.tax_id,
    kind: row.kind,
    contact: row.contact,
    email: row.email,
    phone: row.phone,
    notes: row.notes,
    updatedAt: limaDate(row.updated_at),
    logoAssetId: row.logo_asset_id ?? null,
  };
}

function mapIdentity(row: QueryResultRow | undefined): FirmIdentity {
  if (!row) return { ...EMPTY_IDENTITY };
  return {
    legalName: row.legal_name ?? "",
    ruc: row.ruc ?? "",
    address: row.address ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    website: row.website ?? "",
    logoAssetId: row.logo_asset_id ?? null,
    updatedAt: iso(row.updated_at),
  };
}

function mapAsset(row: QueryResultRow): BrandAssetRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    purpose: row.purpose,
    originalName: row.original_name,
    storedName: row.stored_name,
    format: row.format as AssetFormat,
    mime: row.mime,
    size: Number(row.size) || 0,
    createdBy: row.created_by ?? null,
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
  };
}

function mapTemplate(row: QueryResultRow): DocTemplateView {
  const kind = TEMPLATE_KIND_VALUES.includes(row.kind) ? (row.kind as TemplateKind) : "otro";
  return {
    id: row.id,
    name: row.name,
    kind,
    clientId: row.client_id ?? null,
    assetId: row.asset_id,
    isDefault: row.is_default === true,
    createdBy: row.created_by ?? null,
    createdAt: iso(row.created_at) ?? "",
    updatedAt: iso(row.updated_at) ?? "",
    fileName: row.asset_original_name,
    format: row.asset_format as AssetFormat,
    size: Number(row.asset_size) || 0,
  };
}

const TEMPLATE_SELECT = `
  SELECT t.*, a.original_name AS asset_original_name, a.format AS asset_format, a.size AS asset_size
  FROM doc_templates t
  JOIN brand_assets a ON a.id = t.asset_id AND a.firm_id = t.firm_id
`;

function mapCase(row: QueryResultRow): Matter {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    tag: row.tag || row.title,
    clientId: row.client_id ?? "",
    client: row.client_name ?? "",
    counterparty: row.counterparty ?? "",
    representedParty: asParty(row.represented_party),
    area: row.area ?? "",
    forum: row.forum ?? "",
    status: row.status,
    lawyer: row.lawyer ?? "",
    description: row.description ?? "",
    notes: row.notes ?? "",
    updatedAt: limaDate(row.updated_at),
  };
}

function mapDocument(row: QueryResultRow): CaseDocument {
  return {
    id: row.id,
    caseId: row.case_id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mime: row.mime,
    size: Number(row.size_bytes),
    uploadedBy: row.uploaded_by ?? undefined,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function mapDeadline(row: QueryResultRow): CaseDeadlineRecord {
  return {
    id: row.id,
    caseId: row.case_id,
    title: row.title,
    dueDate: formatPgDate(row.due_date),
    kind: row.kind,
    materia: row.materia,
    source: row.source,
    done: Boolean(row.done),
  };
}

function asFindingAction(value: unknown): FindingAction | undefined {
  if (value === "replace" || value === "delete" || value === "manual") return value;
  return undefined;
}

function mapFinding(row: QueryResultRow): Finding {
  return {
    id: row.finding_key,
    severity: row.severity,
    title: row.title,
    explanation: row.explanation,
    location: row.location,
    original: row.original,
    proposed: row.proposed,
    suggested: row.suggested,
    action: asFindingAction(row.action),
    citationIds: Array.isArray(row.citation_ids) ? row.citation_ids.map(String) : [],
    status: row.status,
  };
}

const CASE_SELECT = `
  SELECT c.*, cl.name AS client_name
  FROM cases c
  LEFT JOIN clients cl ON cl.id = c.client_id AND cl.firm_id = c.firm_id
`;

/** Lanza si un upsert no tocó filas: el id ya existe en otro estudio. */
function assertWritten(rowCount: number | null, message: string) {
  if (!rowCount) throw new Error(message);
}

async function threadsWithMessages(rows: QueryResultRow[]): Promise<ThreadRecord[]> {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const messages = await getPool().query(
    "SELECT * FROM chat_messages WHERE thread_id = ANY($1::text[]) ORDER BY created_at ASC",
    [ids],
  );
  return rows.map((thread) => ({
    id: thread.id,
    matterId: thread.case_id ?? "",
    title: thread.title,
    updatedAt: new Date(thread.updated_at).toISOString(),
    status: thread.status,
    firmId: thread.firm_id ?? null,
    userId: thread.user_id ?? null,
    messages: messages.rows
      .filter((row) => row.thread_id === thread.id)
      .map(
        (row): ChatMessage => ({
          id: row.id,
          role: row.role,
          content: row.content,
          createdAt: new Date(row.created_at).toISOString(),
          citations: row.citations ?? undefined,
        }),
      ),
  }));
}

const postgresCore: Omit<
  DataStore,
  | IdentityMethods
  | "listAgents"
  | "getAgent"
  | "upsertAgent"
  | "archiveAgent"
  | "listAgentSources"
  | "replaceAgentSources"
  | "listAgentRuns"
  | "getAgentRun"
  | "upsertAgentRun"
  | "countAgentRunsToday"
  | "listAgentProposals"
  | "getAgentProposal"
  | "upsertAgentProposal"
  | "claimAgentProposal"
  | "listAgentJobs"
  | "upsertAgentJob"
  | "listMeetings"
  | "getMeeting"
  | "upsertMeeting"
  | "listExtensionTokens"
  | "createExtensionToken"
  | "findExtensionTokenByHash"
  | "revokeExtensionToken"
  | "revokeAllUserExtensionTokens"
  | "touchExtensionToken"
> = {
  async countUsers() {
    const result = await getPool().query("SELECT COUNT(*)::int AS count FROM users");
    return result.rows[0]?.count ?? 0;
  },
  async listFirmIds() {
    const result = await getPool().query("SELECT id FROM firms ORDER BY created_at ASC");
    return result.rows.map((row) => String(row.id));
  },
  async getFirm(id) {
    const result = await getPool().query("SELECT id, name FROM firms WHERE id = $1", [id]);
    return result.rows[0] ? { id: result.rows[0].id, name: result.rows[0].name } : null;
  },
  async createFirm(firm) {
    await getPool().query("INSERT INTO firms (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING", [
      firm.id,
      firm.name,
    ]);
    return firm;
  },
  async findUserByEmail(email) {
    const result = await getPool().query(
      `SELECT u.*, f.name AS firm_name FROM users u JOIN firms f ON f.id = u.firm_id WHERE lower(u.email) = lower($1)`,
      [email.trim()],
    );
    return result.rows[0] ? mapUser(result.rows[0]) : null;
  },
  async findUserById(id) {
    const result = await getPool().query(
      `SELECT u.*, f.name AS firm_name FROM users u JOIN firms f ON f.id = u.firm_id WHERE u.id = $1`,
      [id],
    );
    return result.rows[0] ? mapUser(result.rows[0]) : null;
  },
  async listUsers(firmId: string) {
    const result = await getPool().query(
      `SELECT u.*, f.name AS firm_name FROM users u JOIN firms f ON f.id = u.firm_id
       WHERE u.firm_id = $1 ORDER BY u.created_at ASC`,
      [firmId],
    );
    return result.rows.map(mapPublicUser);
  },
  async createUser(user) {
    const normalizedEmail = user.email.trim().toLowerCase();
    await getPool().query(
      `INSERT INTO users (id, firm_id, email, name, role, password_hash, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [user.id, user.firmId, normalizedEmail, user.name, user.role, user.passwordHash, user.active !== false],
    );
    const created = await this.findUserById(user.id);
    if (!created) throw new Error("No se pudo crear el usuario.");
    return created;
  },
  async updateUser(firmId: string, userId: string, patch: UserPatch) {
    const result = await getPool().query(
      `UPDATE users
         SET name = COALESCE($3, name),
             role = COALESCE($4, role),
             active = COALESCE($5, active)
       WHERE id = $1 AND firm_id = $2
       RETURNING id`,
      [userId, firmId, patch.name ?? null, patch.role ?? null, patch.active ?? null],
    );
    if (!result.rowCount) return null;
    return this.findUserById(userId);
  },
  async updateUserPassword(userId, passwordHash) {
    await getPool().query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
  },
  async createSession(session: SessionRecord) {
    await getPool().query(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [session.id, session.userId, session.tokenHash, session.expiresAt],
    );
  },
  async findSessionByTokenHash(tokenHash) {
    const result = await getPool().query(
      `SELECT s.id, s.user_id, s.token_hash, s.expires_at,
              u.id AS uid, u.firm_id, u.email, u.name, u.role, u.password_hash, u.active, u.created_at AS user_created_at,
              f.name AS firm_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN firms f ON f.id = u.firm_id
       WHERE s.token_hash = $1 AND s.expires_at > NOW() AND COALESCE(u.active, TRUE) = TRUE`,
      [tokenHash],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      expiresAt: new Date(row.expires_at).toISOString(),
      user: mapUser({
        id: row.uid,
        firm_id: row.firm_id,
        email: row.email,
        name: row.name,
        role: row.role,
        password_hash: row.password_hash,
        active: row.active,
        created_at: row.user_created_at,
        firm_name: row.firm_name,
      }),
    };
  },
  async deleteSessionByTokenHash(tokenHash) {
    await getPool().query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  },
  async deleteUserSessions(userId, exceptTokenHash) {
    await getPool().query("DELETE FROM sessions WHERE user_id = $1 AND token_hash IS DISTINCT FROM $2", [
      userId,
      exceptTokenHash ?? null,
    ]);
  },
  async pruneExpiredSessions() {
    const result = await getPool().query("DELETE FROM sessions WHERE expires_at <= NOW()");
    return result.rowCount ?? 0;
  },

  async getUserTourState(userId) {
    const result = await getPool().query("SELECT tour_state FROM users WHERE id = $1", [userId]);
    return result.rows[0]?.tour_state ?? {};
  },
  async setUserTourState(userId, tourState) {
    await getPool().query("UPDATE users SET tour_state = $2::jsonb WHERE id = $1", [userId, JSON.stringify(tourState ?? {})]);
  },

  async updateUserProfile(userId, patch) {
    const result = await getPool().query("UPDATE users SET name = $2, job_title = $3 WHERE id = $1 RETURNING id", [
      userId,
      patch.name,
      patch.jobTitle,
    ]);
    if (!result.rowCount) return null;
    return this.findUserById(userId);
  },
  async updateUserEmail(userId, email) {
    const normalized = email.trim().toLowerCase();
    const taken = await getPool().query("SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2", [
      normalized,
      userId,
    ]);
    if (taken.rowCount) return "conflict";
    try {
      const result = await getPool().query("UPDATE users SET email = $2 WHERE id = $1", [userId, normalized]);
      return result.rowCount ? "ok" : "not_found";
    } catch (error) {
      // 23505 = violación de índice único (carrera con otro alta o cambio de correo).
      if ((error as { code?: string }).code === "23505") return "conflict";
      throw error;
    }
  },
  async getUserTotp(userId) {
    const result = await getPool().query(
      `SELECT totp_secret_enc, totp_enabled_at, totp_last_step, totp_pending_secret_enc, totp_pending_created_at
       FROM users WHERE id = $1`,
      [userId],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      secretEnc: row.totp_secret_enc ?? null,
      enabledAt: iso(row.totp_enabled_at),
      lastStep: row.totp_last_step === null || row.totp_last_step === undefined ? null : Number(row.totp_last_step),
      pendingSecretEnc: row.totp_pending_secret_enc ?? null,
      pendingCreatedAt: iso(row.totp_pending_created_at),
    };
  },
  async setUserTotpPending(userId, pendingSecretEnc) {
    await getPool().query(
      `UPDATE users SET totp_pending_secret_enc = $2,
         totp_pending_created_at = CASE WHEN $2::text IS NULL THEN NULL ELSE NOW() END
       WHERE id = $1`,
      [userId, pendingSecretEnc],
    );
  },
  async enableUserTotp(userId, secretEnc, lastStep, codes) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE users SET totp_secret_enc = $2, totp_enabled_at = NOW(), totp_last_step = $3,
           totp_pending_secret_enc = NULL, totp_pending_created_at = NULL
         WHERE id = $1`,
        [userId, secretEnc, lastStep],
      );
      await insertRecoveryCodes(client, userId, codes);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
  async disableUserTotp(userId) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE users SET totp_secret_enc = NULL, totp_enabled_at = NULL, totp_last_step = NULL,
           totp_pending_secret_enc = NULL, totp_pending_created_at = NULL
         WHERE id = $1`,
        [userId],
      );
      await client.query("DELETE FROM user_recovery_codes WHERE user_id = $1", [userId]);
      await client.query("DELETE FROM login_challenges WHERE user_id = $1", [userId]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
  async claimTotpStep(userId, step) {
    const result = await getPool().query(
      `UPDATE users SET totp_last_step = $2
       WHERE id = $1 AND totp_secret_enc IS NOT NULL AND (totp_last_step IS NULL OR totp_last_step < $2)`,
      [userId, step],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async replaceRecoveryCodes(userId, codes) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await insertRecoveryCodes(client, userId, codes);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
  async consumeRecoveryCode(userId, codeHash) {
    const result = await getPool().query(
      `UPDATE user_recovery_codes SET used_at = NOW()
       WHERE user_id = $1 AND code_hash = $2 AND used_at IS NULL`,
      [userId, codeHash],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async countRecoveryCodes(userId) {
    const result = await getPool().query(
      "SELECT COUNT(*)::int AS count FROM user_recovery_codes WHERE user_id = $1 AND used_at IS NULL",
      [userId],
    );
    return result.rows[0]?.count ?? 0;
  },
  async createLoginChallenge(challenge: LoginChallengeRecord) {
    await getPool().query(
      `INSERT INTO login_challenges (id, user_id, token_hash, attempts, expires_at) VALUES ($1, $2, $3, $4, $5)`,
      [challenge.id, challenge.userId, challenge.tokenHash, challenge.attempts, challenge.expiresAt],
    );
  },
  async findLoginChallenge(tokenHash) {
    const result = await getPool().query(
      "SELECT * FROM login_challenges WHERE token_hash = $1 AND expires_at > NOW()",
      [tokenHash],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      attempts: Number(row.attempts ?? 0),
      expiresAt: new Date(row.expires_at).toISOString(),
    };
  },
  async incrementLoginChallengeAttempts(id) {
    const result = await getPool().query(
      "UPDATE login_challenges SET attempts = attempts + 1 WHERE id = $1 RETURNING attempts",
      [id],
    );
    return result.rows[0] ? Number(result.rows[0].attempts) : Number.POSITIVE_INFINITY;
  },
  async deleteLoginChallenge(id) {
    await getPool().query("DELETE FROM login_challenges WHERE id = $1", [id]);
  },
  async deleteUserLoginChallenges(userId) {
    await getPool().query("DELETE FROM login_challenges WHERE user_id = $1 OR expires_at <= NOW()", [userId]);
  },

  async listClients(firmId) {
    const result = await getPool().query("SELECT * FROM clients WHERE firm_id = $1 ORDER BY name ASC", [firmId]);
    return result.rows.map(mapClient);
  },
  async getClient(firmId, id) {
    const result = await getPool().query("SELECT * FROM clients WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return result.rows[0] ? mapClient(result.rows[0]) : null;
  },
  async upsertClient(firmId, client) {
    const result = await getPool().query(
      `INSERT INTO clients (id, firm_id, name, tax_id, kind, contact, email, phone, notes, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         tax_id = EXCLUDED.tax_id,
         kind = EXCLUDED.kind,
         contact = EXCLUDED.contact,
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         notes = EXCLUDED.notes,
         updated_at = NOW()
       WHERE clients.firm_id = EXCLUDED.firm_id`,
      [client.id, firmId, client.name, client.taxId, client.kind, client.contact, client.email, client.phone, client.notes],
    );
    assertWritten(result.rowCount, "El cliente pertenece a otro estudio.");
    return (await this.getClient(firmId, client.id)) ?? client;
  },
  async listCases(firmId) {
    const result = await getPool().query(`${CASE_SELECT} WHERE c.firm_id = $1 ORDER BY c.updated_at DESC`, [firmId]);
    return result.rows.map(mapCase);
  },
  async getCase(firmId, id) {
    const result = await getPool().query(`${CASE_SELECT} WHERE c.id = $1 AND c.firm_id = $2`, [id, firmId]);
    return result.rows[0] ? mapCase(result.rows[0]) : null;
  },
  async upsertCase(firmId, matter) {
    const result = await getPool().query(
      `INSERT INTO cases (
         id, firm_id, client_id, code, title, tag, represented_party, counterparty,
         area, forum, status, lawyer, description, notes, updated_at
       ) VALUES (
         $1, $2, (SELECT id FROM clients WHERE id = $3 AND firm_id = $2),
         $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW()
       )
       ON CONFLICT (id) DO UPDATE SET
         client_id = EXCLUDED.client_id,
         code = EXCLUDED.code,
         title = EXCLUDED.title,
         tag = EXCLUDED.tag,
         represented_party = EXCLUDED.represented_party,
         counterparty = EXCLUDED.counterparty,
         area = EXCLUDED.area,
         forum = EXCLUDED.forum,
         status = EXCLUDED.status,
         lawyer = EXCLUDED.lawyer,
         description = EXCLUDED.description,
         notes = EXCLUDED.notes,
         updated_at = NOW()
       WHERE cases.firm_id = EXCLUDED.firm_id`,
      [
        matter.id,
        firmId,
        matter.clientId || null,
        matter.code,
        matter.title,
        matter.tag,
        matter.representedParty,
        matter.counterparty,
        matter.area,
        matter.forum,
        matter.status,
        matter.lawyer,
        matter.description,
        matter.notes,
      ],
    );
    assertWritten(result.rowCount, "El caso pertenece a otro estudio.");
    return (await this.getCase(firmId, matter.id)) ?? matter;
  },

  async listDocuments(firmId, caseId) {
    const result = await getPool().query(
      `SELECT d.* FROM case_documents d JOIN cases c ON c.id = d.case_id
       WHERE c.firm_id = $1 AND ($2::text IS NULL OR d.case_id = $2)
       ORDER BY d.created_at DESC`,
      [firmId, caseId ?? null],
    );
    return result.rows.map(mapDocument);
  },
  async getDocument(firmId, id) {
    const result = await getPool().query(
      `SELECT d.* FROM case_documents d JOIN cases c ON c.id = d.case_id WHERE d.id = $1 AND c.firm_id = $2`,
      [id, firmId],
    );
    return result.rows[0] ? mapDocument(result.rows[0]) : null;
  },
  async createDocument(firmId, doc) {
    const result = await getPool().query(
      `INSERT INTO case_documents (id, case_id, uploaded_by, original_name, stored_name, mime, size_bytes)
       SELECT $1, c.id, $3, $4, $5, $6, $7 FROM cases c WHERE c.id = $2 AND c.firm_id = $8`,
      [doc.id, doc.caseId, doc.uploadedBy ?? null, doc.originalName, doc.storedName, doc.mime, doc.size, firmId],
    );
    assertWritten(result.rowCount, "Caso no encontrado.");
    return doc;
  },
  async deleteDocument(firmId, id) {
    const result = await getPool().query(
      `DELETE FROM case_documents d
       USING cases c
       WHERE d.id = $1 AND c.id = d.case_id AND c.firm_id = $2
       RETURNING d.*`,
      [id, firmId],
    );
    return result.rows[0] ? mapDocument(result.rows[0]) : null;
  },
  async listDeadlines(firmId, caseId) {
    const result = await getPool().query(
      `SELECT d.* FROM case_deadlines d JOIN cases c ON c.id = d.case_id
       WHERE c.firm_id = $1 AND ($2::text IS NULL OR d.case_id = $2)
       ORDER BY d.due_date ASC`,
      [firmId, caseId ?? null],
    );
    return result.rows.map(mapDeadline);
  },
  async upsertDeadline(firmId, deadline) {
    const result = await getPool().query(
      `INSERT INTO case_deadlines (id, case_id, title, due_date, kind, materia, source, done)
       SELECT $1, c.id, $3, $4, $5, $6, $7, $8 FROM cases c WHERE c.id = $2 AND c.firm_id = $9
       ON CONFLICT (id) DO UPDATE SET
         case_id = EXCLUDED.case_id,
         title = EXCLUDED.title,
         due_date = EXCLUDED.due_date,
         kind = EXCLUDED.kind,
         materia = EXCLUDED.materia,
         source = EXCLUDED.source,
         done = EXCLUDED.done
       WHERE EXISTS (SELECT 1 FROM cases c2 WHERE c2.id = case_deadlines.case_id AND c2.firm_id = $9)`,
      [
        deadline.id,
        deadline.caseId,
        deadline.title,
        deadline.dueDate,
        deadline.kind,
        deadline.materia,
        deadline.source,
        deadline.done,
        firmId,
      ],
    );
    assertWritten(result.rowCount, "Caso no encontrado.");
    return deadline;
  },
  async deleteDeadline(firmId, id) {
    const result = await getPool().query(
      `DELETE FROM case_deadlines d
       USING cases c
       WHERE d.id = $1 AND c.id = d.case_id AND c.firm_id = $2`,
      [id, firmId],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async listNotes(firmId, caseId) {
    const result = await getPool().query(
      `SELECT n.* FROM case_notes n JOIN cases c ON c.id = n.case_id
       WHERE n.case_id = $1 AND c.firm_id = $2 ORDER BY n.created_at DESC`,
      [caseId, firmId],
    );
    return result.rows.map(
      (row): CaseNoteRecord => ({
        id: row.id,
        caseId: row.case_id,
        authorId: row.author_id,
        body: row.body,
        createdAt: new Date(row.created_at).toISOString(),
      }),
    );
  },
  async createNote(firmId, note) {
    const result = await getPool().query(
      `INSERT INTO case_notes (id, case_id, author_id, body)
       SELECT $1, c.id, $3, $4 FROM cases c WHERE c.id = $2 AND c.firm_id = $5`,
      [note.id, note.caseId, note.authorId, note.body, firmId],
    );
    assertWritten(result.rowCount, "Caso no encontrado.");
    return note;
  },

  async listThreads(scope: AccessScope) {
    const threads = await getPool().query(
      `SELECT * FROM chat_threads WHERE firm_id = $1 AND ($3::boolean OR user_id = $2) ORDER BY updated_at DESC`,
      [scope.firmId, scope.userId, scope.privileged],
    );
    return threadsWithMessages(threads.rows);
  },
  async getThread(scope, id) {
    const threads = await getPool().query(
      `SELECT * FROM chat_threads WHERE id = $1 AND firm_id = $2 AND ($4::boolean OR user_id = $3)`,
      [id, scope.firmId, scope.userId, scope.privileged],
    );
    return (await threadsWithMessages(threads.rows))[0] ?? null;
  },
  async ensureThread(scope, input) {
    const result = await getPool().query(
      `INSERT INTO chat_threads (id, firm_id, user_id, case_id, title, status, updated_at)
       VALUES ($1, $2, $3, (SELECT id FROM cases WHERE id = $4 AND firm_id = $2), $5, 'lista', NOW())
       ON CONFLICT (id) DO UPDATE SET updated_at = NOW()
       WHERE chat_threads.firm_id = EXCLUDED.firm_id
         AND ($6::boolean OR chat_threads.user_id = EXCLUDED.user_id)
       RETURNING *`,
      [input.id, scope.firmId, scope.userId, input.matterId || null, input.title || "Nueva conversación", scope.privileged],
    );
    if (!result.rows[0]) return null;
    return (await threadsWithMessages(result.rows))[0] ?? null;
  },
  async appendChatMessage(threadId, message) {
    await getPool().query(
      `INSERT INTO chat_messages (id, thread_id, role, content, citations, created_at)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO NOTHING`,
      [message.id, threadId, message.role, message.content, message.citations ? JSON.stringify(message.citations) : null, message.createdAt],
    );
    await getPool().query("UPDATE chat_threads SET updated_at = NOW() WHERE id = $1", [threadId]);
  },
  async updateChatMessageContent(threadId, messageId, content) {
    const result = await getPool().query(
      `UPDATE chat_messages SET content = $1 WHERE id = $2 AND thread_id = $3`,
      [content, messageId, threadId],
    );
    return (result.rowCount ?? 0) > 0;
  },

  async saveFindings(firmId, reviewId, caseId, findings: Finding[]) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM review_findings WHERE firm_id = $1 AND review_id = $2", [firmId, reviewId]);
      for (const finding of findings) {
        await client.query(
          `INSERT INTO review_findings (
             id, firm_id, review_id, case_id, finding_key, severity, title, explanation, location,
             original, proposed, suggested, action, citation_ids, status
           ) VALUES (
             $1, $2, $3, (SELECT id FROM cases WHERE id = $4 AND firm_id = $2),
             $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb, $15
           )
           ON CONFLICT (id) DO UPDATE SET
             proposed = EXCLUDED.proposed,
             action = EXCLUDED.action,
             citation_ids = EXCLUDED.citation_ids,
             status = EXCLUDED.status,
             updated_at = NOW()
           WHERE review_findings.firm_id = EXCLUDED.firm_id`,
          [
            `${reviewId}-${finding.id}`,
            firmId,
            reviewId,
            caseId,
            finding.id,
            finding.severity,
            finding.title,
            finding.explanation,
            finding.location,
            finding.original,
            finding.proposed,
            finding.suggested ?? finding.proposed,
            finding.action ?? null,
            JSON.stringify(finding.citationIds ?? []),
            finding.status,
          ],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  },
  async updateFinding(firmId, reviewId, findingKey, patch) {
    const result = await getPool().query(
      `UPDATE review_findings
         SET status = COALESCE($4, status), proposed = COALESCE($5, proposed), updated_at = NOW()
       WHERE firm_id = $1 AND review_id = $2 AND finding_key = $3`,
      [firmId, reviewId, findingKey, patch.status ?? null, patch.proposed ?? null],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async listFindings(firmId, reviewId) {
    const result = await getPool().query(
      "SELECT * FROM review_findings WHERE firm_id = $1 AND review_id = $2 ORDER BY created_at ASC",
      [firmId, reviewId],
    );
    return result.rows.map(mapFinding);
  },
};

function mapAgent(row: QueryResultRow): AgentRecord {
  // Columnas de 005 en NULL (agentes anteriores al estudio): normalizeAgent pone los valores por defecto.
  return normalizeAgent({
    id: row.id,
    firmId: row.firm_id,
    slug: row.slug,
    name: row.name,
    role: row.role,
    mission: row.mission,
    instructions: row.instructions,
    allowedTools: Array.isArray(row.allowed_tools) ? row.allowed_tools : [],
    triggers: Array.isArray(row.triggers) ? row.triggers : [],
    autonomy: row.autonomy,
    runDaily: Boolean(row.run_daily),
    dailyLimit: Number(row.daily_limit),
    modelTier: row.model_tier,
    enabled: Boolean(row.enabled),
    look: row.look ?? undefined,
    tone: row.tone ?? undefined,
    rules: row.rules ?? undefined,
    prompt: row.prompt ?? undefined,
    ownerId: row.owner_id ?? null,
    teamId: row.team_id ?? null,
    archivedAt: row.archived_at ? new Date(row.archived_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  });
}

function mapSource(row: QueryResultRow): AgentSourceRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    agentId: row.agent_id,
    kind: row.kind === "policy" ? "policy" : "document",
    title: row.title,
    content: row.content,
    meta: row.meta && typeof row.meta === "object" ? row.meta : {},
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function mapRun(row: QueryResultRow): AgentRunRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    agentId: row.agent_id,
    triggerType: row.trigger_type,
    triggerPayload: row.trigger_payload ?? {},
    status: row.status,
    summary: row.summary,
    trace: Array.isArray(row.trace) ? row.trace : [],
    tokensIn: Number(row.tokens_in),
    tokensOut: Number(row.tokens_out),
    estimatedCostUsd: Number(row.estimated_cost_usd),
    startedAt: new Date(row.started_at).toISOString(),
    finishedAt: row.finished_at ? new Date(row.finished_at).toISOString() : null,
  };
}

function mapProposal(row: QueryResultRow): AgentProposalRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    agentId: row.agent_id,
    runId: row.run_id,
    caseId: row.case_id,
    clientId: row.client_id,
    title: row.title,
    description: row.description,
    actionType: row.action_type,
    payload: row.payload ?? {},
    status: row.status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

type IdentityMethods =
  | "getFirmIdentity"
  | "saveFirmIdentity"
  | "setFirmLogo"
  | "createAsset"
  | "getAsset"
  | "deleteAsset"
  | "setClientLogo"
  | "listTemplates"
  | "getTemplate"
  | "createTemplate"
  | "updateTemplate"
  | "setDefaultTemplate"
  | "deleteTemplate";

/** Identidad del estudio, logos y plantillas. Toda consulta filtra por firm_id. */
const postgresIdentity: Pick<DataStore, IdentityMethods> = {
  async getFirmIdentity(firmId: string) {
    const firm = await getPool().query("SELECT 1 FROM firms WHERE id = $1", [firmId]);
    if (!firm.rowCount) return null;
    const result = await getPool().query("SELECT * FROM firm_identity WHERE firm_id = $1", [firmId]);
    return mapIdentity(result.rows[0]);
  },
  async saveFirmIdentity(firmId: string, patch: Omit<FirmIdentity, "logoAssetId" | "updatedAt">, userId: string | null) {
    const result = await getPool().query(
      `INSERT INTO firm_identity (firm_id, legal_name, ruc, address, phone, email, website, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (firm_id) DO UPDATE SET
         legal_name = EXCLUDED.legal_name,
         ruc = EXCLUDED.ruc,
         address = EXCLUDED.address,
         phone = EXCLUDED.phone,
         email = EXCLUDED.email,
         website = EXCLUDED.website,
         updated_by = EXCLUDED.updated_by,
         updated_at = NOW()
       RETURNING *`,
      [firmId, patch.legalName, patch.ruc, patch.address, patch.phone, patch.email, patch.website, userId],
    );
    return mapIdentity(result.rows[0]);
  },
  async setFirmLogo(firmId: string, assetId: string | null) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const current = await client.query("SELECT logo_asset_id FROM firm_identity WHERE firm_id = $1 FOR UPDATE", [firmId]);
      const previous: string | null = current.rows[0]?.logo_asset_id ?? null;
      await client.query(
        `INSERT INTO firm_identity (firm_id, logo_asset_id, updated_at)
         VALUES ($1, (SELECT id FROM brand_assets WHERE id = $2 AND firm_id = $1), NOW())
         ON CONFLICT (firm_id) DO UPDATE SET logo_asset_id = EXCLUDED.logo_asset_id, updated_at = NOW()`,
        [firmId, assetId],
      );
      await client.query("COMMIT");
      return { previous };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  },
  async createAsset(asset: BrandAssetRecord) {
    const result = await getPool().query(
      `INSERT INTO brand_assets (id, firm_id, purpose, original_name, stored_name, format, mime, size, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        asset.id,
        asset.firmId,
        asset.purpose,
        asset.originalName,
        asset.storedName,
        asset.format,
        asset.mime,
        asset.size,
        asset.createdBy,
        asset.createdAt,
      ],
    );
    return mapAsset(result.rows[0]);
  },
  async getAsset(firmId: string, id: string) {
    const result = await getPool().query("SELECT * FROM brand_assets WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return result.rows[0] ? mapAsset(result.rows[0]) : null;
  },
  async deleteAsset(firmId: string, id: string) {
    // firm_identity.logo_asset_id y clients.logo_asset_id pasan a NULL por ON DELETE SET NULL.
    const result = await getPool().query("DELETE FROM brand_assets WHERE id = $1 AND firm_id = $2 RETURNING *", [id, firmId]);
    return result.rows[0] ? mapAsset(result.rows[0]) : null;
  },
  async setClientLogo(firmId: string, clientId: string, assetId: string | null) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const current = await client.query("SELECT logo_asset_id FROM clients WHERE id = $1 AND firm_id = $2 FOR UPDATE", [
        clientId,
        firmId,
      ]);
      if (!current.rowCount) {
        await client.query("ROLLBACK");
        return null;
      }
      const previous: string | null = current.rows[0].logo_asset_id ?? null;
      await client.query(
        `UPDATE clients SET logo_asset_id = (SELECT id FROM brand_assets WHERE id = $3 AND firm_id = $2)
         WHERE id = $1 AND firm_id = $2`,
        [clientId, firmId, assetId],
      );
      await client.query("COMMIT");
      return { previous };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  },
  async listTemplates(firmId: string) {
    const result = await getPool().query(`${TEMPLATE_SELECT} WHERE t.firm_id = $1 ORDER BY t.name ASC`, [firmId]);
    return result.rows.map(mapTemplate);
  },
  async getTemplate(firmId: string, id: string) {
    const result = await getPool().query(`${TEMPLATE_SELECT} WHERE t.id = $1 AND t.firm_id = $2`, [id, firmId]);
    return result.rows[0] ? mapTemplate(result.rows[0]) : null;
  },
  async createTemplate(template: DocTemplateRecord) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      if (template.clientId) {
        const owner = await client.query("SELECT 1 FROM clients WHERE id = $1 AND firm_id = $2", [template.clientId, template.firmId]);
        if (!owner.rowCount) throw new Error("Cliente no encontrado.");
      }
      const asset = await client.query("SELECT 1 FROM brand_assets WHERE id = $1 AND firm_id = $2", [template.assetId, template.firmId]);
      if (!asset.rowCount) throw new Error("Archivo de la plantilla no encontrado.");
      if (template.isDefault) {
        await client.query(
          `UPDATE doc_templates SET is_default = FALSE
           WHERE firm_id = $1 AND kind = $2 AND COALESCE(client_id, '') = COALESCE($3::text, '') AND is_default`,
          [template.firmId, template.kind, template.clientId],
        );
      }
      await client.query(
        `INSERT INTO doc_templates (id, firm_id, name, kind, client_id, asset_id, is_default, created_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          template.id,
          template.firmId,
          template.name,
          template.kind,
          template.clientId,
          template.assetId,
          template.isDefault,
          template.createdBy,
          template.createdAt,
          template.updatedAt,
        ],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
    const saved = await postgresIdentity.getTemplate(template.firmId, template.id);
    if (!saved) throw new Error("No se pudo guardar la plantilla.");
    return saved;
  },
  async updateTemplate(
    firmId: string,
    id: string,
    patch: Partial<Pick<DocTemplateRecord, "name" | "kind" | "clientId" | "assetId">>,
  ) {
    const current = await postgresIdentity.getTemplate(firmId, id);
    if (!current) return null;
    if (patch.clientId) {
      const owner = await getPool().query("SELECT 1 FROM clients WHERE id = $1 AND firm_id = $2", [patch.clientId, firmId]);
      if (!owner.rowCount) throw new Error("Cliente no encontrado.");
    }
    if (patch.assetId) {
      const asset = await getPool().query("SELECT 1 FROM brand_assets WHERE id = $1 AND firm_id = $2", [patch.assetId, firmId]);
      if (!asset.rowCount) throw new Error("Archivo no encontrado.");
    }
    const name = patch.name ?? current.name;
    const kind = patch.kind ?? current.kind;
    const clientId = patch.clientId !== undefined ? patch.clientId : current.clientId;
    const assetId = patch.assetId ?? current.assetId;
    // Al cambiar de tipo o de cliente deja de ser predeterminada (evita dos en el mismo grupo).
    const regrouped = kind !== current.kind || clientId !== current.clientId;
    await getPool().query(
      `UPDATE doc_templates
       SET name = $3, kind = $4, client_id = $5, asset_id = $6,
           is_default = CASE WHEN $7::boolean THEN FALSE ELSE is_default END, updated_at = NOW()
       WHERE id = $1 AND firm_id = $2`,
      [id, firmId, name, kind, clientId, assetId, regrouped],
    );
    return postgresIdentity.getTemplate(firmId, id);
  },
  async setDefaultTemplate(firmId: string, id: string, isDefault: boolean) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const found = await client.query("SELECT kind, client_id FROM doc_templates WHERE id = $1 AND firm_id = $2 FOR UPDATE", [
        id,
        firmId,
      ]);
      if (!found.rowCount) {
        await client.query("ROLLBACK");
        return null;
      }
      if (isDefault) {
        await client.query(
          `UPDATE doc_templates SET is_default = FALSE
           WHERE firm_id = $1 AND kind = $2 AND COALESCE(client_id, '') = COALESCE($3::text, '') AND is_default AND id <> $4`,
          [firmId, found.rows[0].kind, found.rows[0].client_id, id],
        );
      }
      await client.query("UPDATE doc_templates SET is_default = $3, updated_at = NOW() WHERE id = $1 AND firm_id = $2", [
        id,
        firmId,
        isDefault,
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
    return postgresIdentity.getTemplate(firmId, id);
  },
  async deleteTemplate(firmId: string, id: string) {
    const current = await postgresIdentity.getTemplate(firmId, id);
    if (!current) return null;
    await getPool().query("DELETE FROM doc_templates WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return current;
  },
};

export const postgresStore: DataStore = Object.assign(postgresCore, postgresIdentity, {
  async listAgents(firmId: string) {
    const result = await getPool().query(
      "SELECT * FROM agents WHERE firm_id = $1 AND archived_at IS NULL ORDER BY name ASC",
      [firmId],
    );
    return result.rows.map(mapAgent);
  },
  async getAgent(firmId: string, id: string) {
    const result = await getPool().query("SELECT * FROM agents WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return result.rows[0] ? mapAgent(result.rows[0]) : null;
  },
  async upsertAgent(agent: AgentRecord) {
    // archived_at no se toca aquí: archivar es una operación aparte (archiveAgent).
    const result = await getPool().query(
      `INSERT INTO agents (
         id, firm_id, slug, name, role, mission, instructions, allowed_tools, triggers,
         autonomy, run_daily, daily_limit, model_tier, enabled,
         look, tone, rules, prompt, owner_id, team_id, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20, NOW())
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name, role = EXCLUDED.role, mission = EXCLUDED.mission,
         instructions = EXCLUDED.instructions, allowed_tools = EXCLUDED.allowed_tools,
         triggers = EXCLUDED.triggers, autonomy = EXCLUDED.autonomy, run_daily = EXCLUDED.run_daily,
         daily_limit = EXCLUDED.daily_limit, model_tier = EXCLUDED.model_tier,
         enabled = EXCLUDED.enabled, look = EXCLUDED.look, tone = EXCLUDED.tone,
         rules = EXCLUDED.rules, prompt = EXCLUDED.prompt, owner_id = EXCLUDED.owner_id,
         team_id = EXCLUDED.team_id, updated_at = NOW()
       WHERE agents.firm_id = EXCLUDED.firm_id
       RETURNING *`,
      [
        agent.id,
        agent.firmId,
        agent.slug,
        agent.name,
        agent.role,
        agent.mission,
        agent.instructions,
        JSON.stringify(agent.allowedTools),
        JSON.stringify(agent.triggers),
        agent.autonomy,
        agent.runDaily,
        agent.dailyLimit,
        agent.modelTier,
        agent.enabled,
        JSON.stringify(agent.look),
        agent.tone,
        JSON.stringify(agent.rules),
        agent.prompt,
        agent.ownerId,
        agent.teamId,
      ],
    );
    assertWritten(result.rowCount, "El agente pertenece a otro estudio.");
    return mapAgent(result.rows[0]);
  },
  async archiveAgent(firmId: string, id: string, archivedAt: string) {
    const result = await getPool().query(
      `UPDATE agents SET archived_at = $3, enabled = FALSE, updated_at = NOW()
       WHERE id = $1 AND firm_id = $2 AND archived_at IS NULL`,
      [id, firmId, archivedAt],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async listAgentSources(firmId: string, agentId: string) {
    const result = await getPool().query(
      "SELECT * FROM agent_sources WHERE firm_id = $1 AND agent_id = $2 ORDER BY created_at ASC, id ASC",
      [firmId, agentId],
    );
    return result.rows.map(mapSource);
  },
  async replaceAgentSources(firmId: string, agentId: string, sources: AgentSourceRecord[]) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const owner = await client.query("SELECT 1 FROM agents WHERE id = $1 AND firm_id = $2 FOR UPDATE", [agentId, firmId]);
      if (!owner.rowCount) throw new Error("El agente pertenece a otro estudio.");
      await client.query("DELETE FROM agent_sources WHERE firm_id = $1 AND agent_id = $2", [firmId, agentId]);
      for (const source of sources) {
        await client.query(
          `INSERT INTO agent_sources (id, firm_id, agent_id, kind, title, content, meta, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [source.id, firmId, agentId, source.kind, source.title, source.content, JSON.stringify(source.meta), source.createdAt],
        );
      }
      await client.query("COMMIT");
      return sources.map((source) => ({ ...source, firmId, agentId }));
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  },
  async listAgentRuns(firmId: string, agentId?: string) {
    const result = await getPool().query(
      `SELECT * FROM agent_runs WHERE firm_id = $1 AND ($2::text IS NULL OR agent_id = $2)
       ORDER BY started_at DESC LIMIT 200`,
      [firmId, agentId ?? null],
    );
    return result.rows.map(mapRun);
  },
  async getAgentRun(firmId: string, id: string) {
    const result = await getPool().query("SELECT * FROM agent_runs WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return result.rows[0] ? mapRun(result.rows[0]) : null;
  },
  async upsertAgentRun(run: AgentRunRecord) {
    await getPool().query(
      `INSERT INTO agent_runs (
         id, firm_id, agent_id, trigger_type, trigger_payload, status, summary, trace,
         tokens_in, tokens_out, estimated_cost_usd, started_at, finished_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (id) DO UPDATE SET
         status = EXCLUDED.status, summary = EXCLUDED.summary, trace = EXCLUDED.trace,
         tokens_in = EXCLUDED.tokens_in, tokens_out = EXCLUDED.tokens_out,
         estimated_cost_usd = EXCLUDED.estimated_cost_usd, finished_at = EXCLUDED.finished_at
       WHERE agent_runs.firm_id = EXCLUDED.firm_id`,
      [
        run.id,
        run.firmId,
        run.agentId,
        run.triggerType,
        JSON.stringify(run.triggerPayload),
        run.status,
        run.summary,
        JSON.stringify(run.trace),
        run.tokensIn,
        run.tokensOut,
        run.estimatedCostUsd,
        run.startedAt,
        run.finishedAt,
      ],
    );
    return run;
  },
  async countAgentRunsToday(firmId: string, agentId: string, day: string) {
    const result = await getPool().query(
      `SELECT COUNT(*)::int AS count FROM agent_runs
       WHERE firm_id = $1 AND agent_id = $2 AND (started_at AT TIME ZONE 'America/Lima')::date = $3::date`,
      [firmId, agentId, day],
    );
    return result.rows[0]?.count ?? 0;
  },
  async listAgentProposals(firmId: string, status?: string) {
    const result = await getPool().query(
      `SELECT * FROM agent_proposals WHERE firm_id = $1 AND ($2::text IS NULL OR status = $2)
       ORDER BY created_at DESC LIMIT 500`,
      [firmId, status ?? null],
    );
    return result.rows.map(mapProposal);
  },
  async getAgentProposal(firmId: string, id: string) {
    const result = await getPool().query("SELECT * FROM agent_proposals WHERE id = $1 AND firm_id = $2", [id, firmId]);
    return result.rows[0] ? mapProposal(result.rows[0]) : null;
  },
  async upsertAgentProposal(proposal: AgentProposalRecord) {
    const result = await getPool().query(
      `INSERT INTO agent_proposals (
         id, firm_id, agent_id, run_id, case_id, client_id, title, description,
         action_type, payload, status, reviewed_by, reviewed_at, created_at
       ) VALUES (
         $1, $2, $3, $4,
         (SELECT id FROM cases WHERE id = $5 AND firm_id = $2),
         (SELECT id FROM clients WHERE id = $6 AND firm_id = $2),
         $7, $8, $9, $10, $11, $12, $13, $14
       )
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title, description = EXCLUDED.description, payload = EXCLUDED.payload,
         status = EXCLUDED.status, reviewed_by = EXCLUDED.reviewed_by, reviewed_at = EXCLUDED.reviewed_at
       WHERE agent_proposals.firm_id = EXCLUDED.firm_id`,
      [
        proposal.id,
        proposal.firmId,
        proposal.agentId,
        proposal.runId,
        proposal.caseId,
        proposal.clientId,
        proposal.title,
        proposal.description,
        proposal.actionType,
        JSON.stringify(proposal.payload),
        proposal.status,
        proposal.reviewedBy,
        proposal.reviewedAt,
        proposal.createdAt,
      ],
    );
    assertWritten(result.rowCount, "La propuesta pertenece a otro estudio.");
    return proposal;
  },
  async claimAgentProposal(
    firmId: string,
    id: string,
    next: { status: AgentProposalRecord["status"]; reviewedBy: string | null; reviewedAt: string },
  ) {
    const result = await getPool().query(
      `UPDATE agent_proposals SET status = $3, reviewed_by = $4, reviewed_at = $5
       WHERE id = $1 AND firm_id = $2 AND status = 'pending'
       RETURNING *`,
      [id, firmId, next.status, next.reviewedBy, next.reviewedAt],
    );
    return result.rows[0] ? mapProposal(result.rows[0]) : null;
  },
  async listAgentJobs(firmId: string) {
    const result = await getPool().query("SELECT * FROM agent_jobs WHERE firm_id = $1 ORDER BY created_at DESC", [firmId]);
    return result.rows.map(
      (row): AgentJobRecord => ({
        id: row.id,
        firmId: row.firm_id,
        parentJobId: row.parent_job_id,
        fromAgentId: row.from_agent_id,
        toAgentId: row.to_agent_id,
        instructions: row.instructions,
        status: row.status,
        result: row.result,
        depth: Number(row.depth),
        createdAt: new Date(row.created_at).toISOString(),
      }),
    );
  },
  async upsertAgentJob(job: AgentJobRecord) {
    await getPool().query(
      `INSERT INTO agent_jobs (
         id, firm_id, parent_job_id, from_agent_id, to_agent_id, instructions, status, result, depth
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, result = EXCLUDED.result
       WHERE agent_jobs.firm_id = EXCLUDED.firm_id`,
      [
        job.id,
        job.firmId,
        job.parentJobId,
        job.fromAgentId,
        job.toAgentId,
        job.instructions,
        job.status,
        job.result,
        job.depth,
      ],
    );
    return job;
  },
  async listMeetings(scope: AccessScope) {
    const result = await getPool().query(
      `SELECT * FROM meetings WHERE firm_id = $1 AND ($3::boolean OR created_by = $2) ORDER BY updated_at DESC`,
      [scope.firmId, scope.userId, scope.privileged],
    );
    return result.rows.map(mapMeeting);
  },
  async getMeeting(scope: AccessScope, id: string) {
    const result = await getPool().query(
      `SELECT * FROM meetings WHERE id = $1 AND firm_id = $2 AND ($4::boolean OR created_by = $3)`,
      [id, scope.firmId, scope.userId, scope.privileged],
    );
    return result.rows[0] ? mapMeeting(result.rows[0]) : null;
  },
  async upsertMeeting(meeting: MeetingRecord) {
    const result = await getPool().query(
      `INSERT INTO meetings (
         id, firm_id, case_id, client_id, title, source, meeting_url, started_at, duration_seconds,
         transcript, summary, agreements, risks, open_questions, participants, email_draft, status,
         created_by, created_at, updated_at
       ) VALUES (
         $1, $2,
         (SELECT id FROM cases WHERE id = $3 AND firm_id = $2),
         (SELECT id FROM clients WHERE id = $4 AND firm_id = $2),
         $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW()
       )
       ON CONFLICT (id) DO UPDATE SET
         case_id = EXCLUDED.case_id, client_id = EXCLUDED.client_id, title = EXCLUDED.title,
         source = EXCLUDED.source, meeting_url = EXCLUDED.meeting_url, started_at = EXCLUDED.started_at,
         duration_seconds = EXCLUDED.duration_seconds, transcript = EXCLUDED.transcript,
         summary = EXCLUDED.summary, agreements = EXCLUDED.agreements, risks = EXCLUDED.risks,
         open_questions = EXCLUDED.open_questions, participants = EXCLUDED.participants,
         email_draft = EXCLUDED.email_draft, status = EXCLUDED.status, updated_at = NOW()
       WHERE meetings.firm_id = EXCLUDED.firm_id
       RETURNING *`,
      [
        meeting.id,
        meeting.firmId,
        meeting.caseId,
        meeting.clientId,
        meeting.title,
        meeting.source,
        meeting.meetingUrl,
        meeting.startedAt,
        meeting.durationSeconds,
        meeting.transcript,
        meeting.summary,
        JSON.stringify(meeting.agreements),
        JSON.stringify(meeting.risks),
        JSON.stringify(meeting.openQuestions),
        JSON.stringify(meeting.participants),
        meeting.emailDraft,
        meeting.status,
        meeting.createdBy,
        meeting.createdAt,
      ],
    );
    assertWritten(result.rowCount, "La reunión pertenece a otro estudio.");
    return mapMeeting(result.rows[0]);
  },
  async listExtensionTokens(userId: string) {
    const result = await getPool().query(
      "SELECT * FROM extension_tokens WHERE user_id = $1 ORDER BY created_at DESC",
      [userId],
    );
    return result.rows.map(mapToken);
  },
  async createExtensionToken(token: ExtensionTokenRecord) {
    await getPool().query(
      `INSERT INTO extension_tokens (id, firm_id, user_id, label, token_hash, expires_at, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [token.id, token.firmId, token.userId, token.label, token.tokenHash, token.expiresAt ?? null, token.createdAt],
    );
    return token;
  },
  async findExtensionTokenByHash(tokenHash: string) {
    const result = await getPool().query("SELECT * FROM extension_tokens WHERE token_hash = $1", [tokenHash]);
    return result.rows[0] ? mapToken(result.rows[0]) : null;
  },
  async revokeExtensionToken(id: string, userId: string) {
    const result = await getPool().query(
      `UPDATE extension_tokens SET revoked_at = NOW() WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [id, userId],
    );
    return (result.rowCount ?? 0) > 0;
  },
  async revokeAllUserExtensionTokens(userId: string) {
    await getPool().query(
      `UPDATE extension_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId],
    );
  },
  async touchExtensionToken(id: string) {
    await getPool().query("UPDATE extension_tokens SET last_used_at = NOW() WHERE id = $1", [id]);
  },
} satisfies Partial<DataStore>);

function mapMeeting(row: QueryResultRow): MeetingRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    caseId: row.case_id,
    clientId: row.client_id,
    title: row.title,
    source: row.source,
    meetingUrl: row.meeting_url ?? "",
    startedAt: row.started_at ? new Date(row.started_at).toISOString() : null,
    durationSeconds: Number(row.duration_seconds ?? 0),
    transcript: row.transcript ?? "",
    summary: row.summary ?? "",
    agreements: (Array.isArray(row.agreements) ? row.agreements : []) as Agreement[],
    risks: Array.isArray(row.risks) ? row.risks.map(String) : [],
    openQuestions: Array.isArray(row.open_questions) ? row.open_questions.map(String) : [],
    participants: Array.isArray(row.participants) ? row.participants.map(String) : [],
    emailDraft: row.email_draft ?? "",
    status: row.status,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function mapToken(row: QueryResultRow): ExtensionTokenRecord {
  return {
    id: row.id,
    firmId: row.firm_id,
    userId: row.user_id,
    label: row.label,
    tokenHash: row.token_hash,
    lastUsedAt: row.last_used_at ? new Date(row.last_used_at).toISOString() : null,
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function postgresRoleLabel(role: RoleId) {
  return ROLE_LABELS[role];
}

/** Pool compartido para módulos fuera del DataStore (p. ej. solicitudes de demo). */
export function getPgPool() {
  return getPool();
}

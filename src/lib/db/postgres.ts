import { Pool, type QueryResultRow } from "pg";
import { ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import type { CaseDocument, ChatMessage, Client, Conversation, Finding, Matter, RepresentedParty } from "@/lib/types";
import type {
  CaseDeadlineRecord,
  CaseNoteRecord,
  DataStore,
  SessionRecord,
  UserRecord,
} from "@/lib/db/types";

let pool: Pool | null = null;

function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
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
  };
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
    updatedAt: new Date(row.updated_at).toISOString().slice(0, 10),
  };
}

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
    updatedAt: new Date(row.updated_at).toISOString().slice(0, 10),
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

const CASE_SELECT = `
  SELECT c.*, cl.name AS client_name
  FROM cases c
  LEFT JOIN clients cl ON cl.id = c.client_id
`;

export const postgresStore: DataStore = {
  async countUsers() {
    const result = await getPool().query("SELECT COUNT(*)::int AS count FROM users");
    return result.rows[0]?.count ?? 0;
  },
  async findUserByEmail(email) {
    const result = await getPool().query(
      `SELECT u.*, f.name AS firm_name FROM users u JOIN firms f ON f.id = u.firm_id WHERE lower(u.email) = lower($1)`,
      [email],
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
  async createUser(user) {
    await getPool().query(
      `INSERT INTO users (id, firm_id, email, name, role, password_hash) VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, user.firmId, user.email, user.name, user.role, user.passwordHash],
    );
    const created = await this.findUserById(user.id);
    if (!created) throw new Error("No se pudo crear el usuario.");
    return created;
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
              u.id AS uid, u.firm_id, u.email, u.name, u.role, u.password_hash, f.name AS firm_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN firms f ON f.id = u.firm_id
       WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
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
        firm_name: row.firm_name,
      }),
    };
  },
  async deleteSessionByTokenHash(tokenHash) {
    await getPool().query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  },
  async listClients() {
    const result = await getPool().query("SELECT * FROM clients ORDER BY name ASC");
    return result.rows.map(mapClient);
  },
  async getClient(id) {
    const result = await getPool().query("SELECT * FROM clients WHERE id = $1", [id]);
    return result.rows[0] ? mapClient(result.rows[0]) : null;
  },
  async upsertClient(client) {
    const firm = await getPool().query("SELECT id FROM firms ORDER BY created_at ASC LIMIT 1");
    const firmId = firm.rows[0]?.id;
    if (!firmId) throw new Error("No hay un estudio configurado.");
    await getPool().query(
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
         updated_at = NOW()`,
      [client.id, firmId, client.name, client.taxId, client.kind, client.contact, client.email, client.phone, client.notes],
    );
    return (await this.getClient(client.id)) ?? client;
  },
  async listCases() {
    const result = await getPool().query(`${CASE_SELECT} ORDER BY c.updated_at DESC`);
    return result.rows.map(mapCase);
  },
  async getCase(id) {
    const result = await getPool().query(`${CASE_SELECT} WHERE c.id = $1`, [id]);
    return result.rows[0] ? mapCase(result.rows[0]) : null;
  },
  async upsertCase(matter) {
    const firm = await getPool().query("SELECT id FROM firms ORDER BY created_at ASC LIMIT 1");
    const firmId = firm.rows[0]?.id;
    if (!firmId) throw new Error("No hay un estudio configurado.");
    await getPool().query(
      `INSERT INTO cases (
         id, firm_id, client_id, code, title, tag, represented_party, counterparty,
         area, forum, status, lawyer, description, notes, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, NOW())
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
         updated_at = NOW()`,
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
    return (await this.getCase(matter.id)) ?? matter;
  },
  async listDocuments(caseId) {
    const result = caseId
      ? await getPool().query("SELECT * FROM case_documents WHERE case_id = $1 ORDER BY created_at DESC", [caseId])
      : await getPool().query("SELECT * FROM case_documents ORDER BY created_at DESC");
    return result.rows.map(mapDocument);
  },
  async getDocument(id) {
    const result = await getPool().query("SELECT * FROM case_documents WHERE id = $1", [id]);
    return result.rows[0] ? mapDocument(result.rows[0]) : null;
  },
  async createDocument(doc) {
    await getPool().query(
      `INSERT INTO case_documents (id, case_id, uploaded_by, original_name, stored_name, mime, size_bytes)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [doc.id, doc.caseId, doc.uploadedBy ?? null, doc.originalName, doc.storedName, doc.mime, doc.size],
    );
    return doc;
  },
  async listDeadlines(caseId) {
    const result = caseId
      ? await getPool().query("SELECT * FROM case_deadlines WHERE case_id = $1 ORDER BY due_date ASC", [caseId])
      : await getPool().query("SELECT * FROM case_deadlines ORDER BY due_date ASC");
    return result.rows.map(
      (row): CaseDeadlineRecord => ({
        id: row.id,
        caseId: row.case_id,
        title: row.title,
        dueDate: new Date(row.due_date).toISOString().slice(0, 10),
        kind: row.kind,
        materia: row.materia,
        source: row.source,
        done: Boolean(row.done),
      }),
    );
  },
  async upsertDeadline(deadline) {
    await getPool().query(
      `INSERT INTO case_deadlines (id, case_id, title, due_date, kind, materia, source, done)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         due_date = EXCLUDED.due_date,
         kind = EXCLUDED.kind,
         materia = EXCLUDED.materia,
         source = EXCLUDED.source,
         done = EXCLUDED.done`,
      [
        deadline.id,
        deadline.caseId,
        deadline.title,
        deadline.dueDate,
        deadline.kind,
        deadline.materia,
        deadline.source,
        deadline.done,
      ],
    );
    return deadline;
  },
  async listNotes(caseId) {
    const result = await getPool().query("SELECT * FROM case_notes WHERE case_id = $1 ORDER BY created_at DESC", [caseId]);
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
  async createNote(note) {
    await getPool().query(
      `INSERT INTO case_notes (id, case_id, author_id, body) VALUES ($1,$2,$3,$4)`,
      [note.id, note.caseId, note.authorId, note.body],
    );
    return note;
  },
  async listThreads() {
    const threads = await getPool().query("SELECT * FROM chat_threads ORDER BY updated_at DESC");
    const conversations: Conversation[] = [];
    for (const thread of threads.rows) {
      const messages = await getPool().query(
        "SELECT * FROM chat_messages WHERE thread_id = $1 ORDER BY created_at ASC",
        [thread.id],
      );
      conversations.push({
        id: thread.id,
        matterId: thread.case_id ?? "",
        title: thread.title,
        updatedAt: new Date(thread.updated_at).toISOString(),
        status: thread.status,
        messages: messages.rows.map(
          (row): ChatMessage => ({
            id: row.id,
            role: row.role,
            content: row.content,
            createdAt: new Date(row.created_at).toISOString(),
            citations: row.citations ?? undefined,
          }),
        ),
      });
    }
    return conversations;
  },
  async upsertThread(thread) {
    await getPool().query(
      `INSERT INTO chat_threads (id, case_id, title, status, updated_at)
       VALUES ($1,$2,$3,$4, NOW())
       ON CONFLICT (id) DO UPDATE SET
         case_id = EXCLUDED.case_id,
         title = EXCLUDED.title,
         status = EXCLUDED.status,
         updated_at = NOW()`,
      [thread.id, thread.matterId || null, thread.title, thread.status],
    );
    for (const message of thread.messages) {
      await getPool().query(
        `INSERT INTO chat_messages (id, thread_id, role, content, citations, created_at)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, citations = EXCLUDED.citations`,
        [message.id, thread.id, message.role, message.content, message.citations ? JSON.stringify(message.citations) : null, message.createdAt],
      );
    }
    return thread;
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
  async updateChatMessage(threadId, message) {
    await getPool().query(
      `UPDATE chat_messages SET content = $1, citations = $2 WHERE id = $3 AND thread_id = $4`,
      [message.content, message.citations ? JSON.stringify(message.citations) : null, message.id, threadId],
    );
  },
  async saveFindings(caseId, findings: Finding[]) {
    for (const finding of findings) {
      await getPool().query(
        `INSERT INTO review_findings (
           id, case_id, finding_key, severity, title, explanation, location, original, proposed, suggested, status
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO UPDATE SET
           proposed = EXCLUDED.proposed,
           status = EXCLUDED.status`,
        [
          `${caseId ?? "sin-caso"}-${finding.id}`,
          caseId,
          finding.id,
          finding.severity,
          finding.title,
          finding.explanation,
          finding.location,
          finding.original,
          finding.proposed,
          finding.suggested ?? finding.proposed,
          finding.status,
        ],
      );
    }
  },
};

export function postgresRoleLabel(role: RoleId) {
  return ROLE_LABELS[role];
}

import { randomUUID } from "node:crypto";
import { isDatabaseConfigured } from "@/lib/runtime";
import type { DemoInput } from "@/lib/demo/validate";

export type DemoRequestRecord = {
  id: string;
  name: string;
  firm: string;
  email: string;
  phone: string | null;
  teamSize: string | null;
  message: string;
  source: string;
  createdAt: string;
};

const memory: DemoRequestRecord[] = [];

export function memoryDemoRequests() {
  return memory;
}

export function resetMemoryDemoRequests() {
  memory.length = 0;
}

/**
 * Guarda la solicitud en PostgreSQL si hay DATABASE_URL; si no, en memoria
 * (modo demo/local). Devuelve dónde quedó guardada.
 */
export async function saveDemoRequest(input: DemoInput): Promise<{ record: DemoRequestRecord; stored: "database" | "memory" }> {
  const record: DemoRequestRecord = {
    id: `demo-${randomUUID()}`,
    name: input.name,
    firm: input.firm,
    email: input.email,
    phone: input.phone || null,
    teamSize: input.teamSize || null,
    message: input.message,
    source: input.source,
    createdAt: new Date().toISOString(),
  };
  if (!isDatabaseConfigured()) {
    memory.push(record);
    if (memory.length > 500) memory.shift();
    return { record, stored: "memory" };
  }
  const { getPgPool } = await import("@/lib/db/postgres");
  await getPgPool().query(
    `INSERT INTO demo_requests (id, name, firm, email, phone, team_size, message, source, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [record.id, record.name, record.firm, record.email, record.phone, record.teamSize, record.message, record.source, record.createdAt],
  );
  return { record, stored: "database" };
}

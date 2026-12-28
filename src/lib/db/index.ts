import { memoryStore } from "@/lib/db/memory";
import { postgresStore } from "@/lib/db/postgres";
import type { AccessScope, DataStore } from "@/lib/db/types";
import type { Session } from "@/lib/auth/session";
import { canManageUsers } from "@/lib/auth/session";
import { assertStorageConfigured, isDatabaseConfigured } from "@/lib/runtime";

export { isDatabaseConfigured };

/**
 * Devuelve PostgreSQL si hay DATABASE_URL. Sin ella usa el almacén en memoria,
 * salvo en producción, donde lanza un error claro a menos que se haya definido
 * LEXIA_ALLOW_MEMORY_MODE=true.
 */
export function getStore(): DataStore {
  if (isDatabaseConfigured()) return postgresStore;
  assertStorageConfigured();
  return memoryStore;
}

export function scopeFor(session: Pick<Session, "firmId" | "id" | "role">): AccessScope {
  return { firmId: session.firmId, userId: session.id, privileged: canManageUsers(session.role) };
}

export { memoryStore, resetMemoryStore, DEMO_PASSWORD, DEMO_FIRM_ID, DEMO_ACCOUNTS } from "@/lib/db/memory";

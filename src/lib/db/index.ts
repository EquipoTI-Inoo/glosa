import { memoryStore } from "@/lib/db/memory";
import { postgresStore } from "@/lib/db/postgres";
import type { DataStore } from "@/lib/db/types";

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getStore(): DataStore {
  return isDatabaseConfigured() ? postgresStore : memoryStore;
}

export { memoryStore, resetMemoryStore, DEMO_PASSWORD } from "@/lib/db/memory";

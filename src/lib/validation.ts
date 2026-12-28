import type { AgentActionType, AgentAutonomy, AgentModelTier } from "@/lib/agents/types";
import type { MeetingSource, MeetingStatus } from "@/lib/meetings/types";
import type { ClientKind, MatterStatus, RepresentedParty } from "@/lib/types";

/** Error de validación que las rutas convierten en una respuesta 400. */
export class ValidationError extends Error {
  status = 400 as const;
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export const REPRESENTED_PARTY_VALUES: readonly RepresentedParty[] = [
  "Demandante",
  "Demandado",
  "Tercero",
  "Denunciante",
  "Denunciado",
  "Asesorado",
  "Otra",
];
export const CASE_STATUS_VALUES: readonly MatterStatus[] = ["activo", "en espera", "cerrado"];
export const CLIENT_KIND_VALUES: readonly ClientKind[] = ["Persona Jurídica", "Persona Natural"];
export const MEETING_SOURCE_VALUES: readonly MeetingSource[] = ["manual", "chrome_meet", "chrome_zoom", "upload"];
export const MEETING_STATUS_VALUES: readonly MeetingStatus[] = ["draft", "final"];
export const AGENT_AUTONOMY_VALUES: readonly AgentAutonomy[] = ["observe", "propose", "execute"];
export const AGENT_MODEL_TIER_VALUES: readonly AgentModelTier[] = ["haiku", "sonnet", "opus"];
export const AGENT_ACTION_VALUES: readonly AgentActionType[] = [
  "create_deadline",
  "flag_risk",
  "follow_up_client",
  "generate_minutes",
  "case_note",
];

export function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

/**
 * Valida un enum opcional: si el valor no viene devuelve `fallback`; si viene
 * con un valor fuera de la lista lanza ValidationError.
 */
export function enumField<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
  fallback: T,
): T {
  if (value === undefined || value === null || value === "") return fallback;
  if (!isOneOf(value, allowed)) {
    throw new ValidationError(`${label} no es válido. Valores permitidos: ${allowed.join(", ")}.`);
  }
  return value;
}

/** Fecha calendario YYYY-MM-DD que además existe (no 2026-02-31). */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isoDateField(value: unknown, label: string): string {
  if (!isIsoDate(value)) {
    throw new ValidationError(`${label} debe tener el formato AAAA-MM-DD (por ejemplo, 2027-01-15).`);
  }
  return value;
}

/** Texto opcional: recorta, limita longitud y devuelve fallback si no es string. */
export function textField(value: unknown, fallback = "", max = 20000): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

export function optionalText(value: unknown, max = 20000): string | undefined {
  return typeof value === "string" ? value.trim().slice(0, max) : undefined;
}

export function stringArray(value: unknown, max = 200): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === "string").slice(0, max).map((item) => item.slice(0, 2000));
}

/** Copia solo las claves permitidas (lista blanca). Ignora id, firmId y cualquier otro campo. */
export function pick<T extends Record<string, unknown>, K extends string>(
  body: T | null | undefined,
  keys: readonly K[],
): Partial<Record<K, unknown>> {
  const out: Partial<Record<K, unknown>> = {};
  if (!body || typeof body !== "object") return out;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(body, key)) out[key] = body[key];
  }
  return out;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type");
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    throw new ValidationError("El cuerpo de la petición debe enviarse como application/json.");
  }
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new ValidationError("El cuerpo de la petición debe ser un objeto JSON.");
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError("El cuerpo de la petición no es un JSON válido.");
  }
}

import type { Client, Matter } from "@/lib/types";
import { emailError, phoneError, taxIdError } from "@/lib/forms/validate";
import {
  CASE_STATUS_VALUES,
  CLIENT_KIND_VALUES,
  REPRESENTED_PARTY_VALUES,
  ValidationError,
  enumField,
  optionalText,
} from "@/lib/validation";

/** Campos editables de un caso. id, firmId, client (nombre) y updatedAt los decide el servidor. */
export type CaseInput = Partial<
  Pick<
    Matter,
    | "code"
    | "title"
    | "tag"
    | "clientId"
    | "counterparty"
    | "representedParty"
    | "area"
    | "forum"
    | "status"
    | "lawyer"
    | "description"
    | "notes"
  >
>;

export function parseCaseInput(body: Record<string, unknown> | null | undefined): CaseInput {
  const raw = body ?? {};
  const input: CaseInput = {};
  const text = (key: keyof CaseInput, max: number) => {
    if (key in raw) {
      const value = optionalText(raw[key], max);
      if (value !== undefined) (input as Record<string, unknown>)[key] = value;
    }
  };
  text("code", 120);
  text("title", 300);
  text("tag", 200);
  text("counterparty", 300);
  text("area", 200);
  text("forum", 300);
  text("lawyer", 200);
  text("description", 20000);
  text("notes", 20000);
  if ("clientId" in raw) input.clientId = typeof raw.clientId === "string" ? raw.clientId.trim() : "";
  if ("representedParty" in raw) {
    input.representedParty = enumField(raw.representedParty, REPRESENTED_PARTY_VALUES, "La parte representada", "Asesorado");
  }
  if ("status" in raw) input.status = enumField(raw.status, CASE_STATUS_VALUES, "El estado del caso", "activo");
  return input;
}

/** Campos editables de un cliente. */
export type ClientInput = Partial<Pick<Client, "name" | "taxId" | "kind" | "contact" | "email" | "phone" | "notes">>;

export function parseClientInput(body: Record<string, unknown> | null | undefined): ClientInput {
  const raw = body ?? {};
  const input: ClientInput = {};
  const fields: Array<[keyof ClientInput, number]> = [
    ["name", 300],
    ["taxId", 40],
    ["contact", 200],
    ["email", 200],
    ["phone", 60],
    ["notes", 20000],
  ];
  for (const [key, max] of fields) {
    if (key in raw) {
      const value = optionalText(raw[key], max);
      if (value !== undefined) (input as Record<string, unknown>)[key] = value;
    }
  }
  if ("kind" in raw) input.kind = enumField(raw.kind, CLIENT_KIND_VALUES, "El tipo de cliente", "Persona Jurídica");
  if (input.email) {
    const err = emailError(input.email);
    if (err) throw new ValidationError(err);
  }
  if (input.phone) {
    const err = phoneError(input.phone);
    if (err) throw new ValidationError(err);
  }
  if (input.taxId) {
    const kind = input.kind === "Persona Natural" ? "dni" : input.kind === "Persona Jurídica" ? "ruc" : "ruc-o-dni";
    const err = taxIdError(input.taxId, kind);
    if (err) throw new ValidationError(err);
  }
  return input;
}

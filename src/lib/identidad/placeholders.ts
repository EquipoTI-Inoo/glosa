import type { FirmIdentity } from "@/lib/identidad/types";
import type { Client, Matter } from "@/lib/types";

/**
 * Campos {{…}} de plantillas y hojas membretadas. Los que no se pueden resolver
 * se dejan visibles tal cual para que el abogado los complete.
 */

export const PLACEHOLDER_HELP: ReadonlyArray<{ key: string; label: string }> = [
  { key: "fecha", label: "Fecha de hoy (Lima), p. ej. 30 de diciembre de 2026" },
  { key: "estudio", label: "Razón social del estudio" },
  { key: "ruc", label: "RUC del estudio" },
  { key: "direccion", label: "Dirección del estudio" },
  { key: "telefono", label: "Teléfono del estudio" },
  { key: "correo", label: "Correo del estudio" },
  { key: "web", label: "Web del estudio" },
  { key: "cliente", label: "Nombre del cliente" },
  { key: "cliente_ruc", label: "RUC o DNI del cliente" },
  { key: "expediente", label: "Número de expediente del caso activo" },
  { key: "caso", label: "Título del caso activo" },
  { key: "juzgado", label: "Juzgado o sede del caso" },
  { key: "contraparte", label: "Contraparte del caso" },
  { key: "materia", label: "Materia del caso" },
  { key: "abogado", label: "Abogado responsable (o el usuario actual)" },
  { key: "contenido", label: "Solo en hojas membretadas: lugar donde va el texto del documento" },
];

export type PlaceholderValues = Record<string, string>;

const ALIASES: Record<string, string> = {
  razon_social: "estudio",
  firma: "estudio",
  ruc_estudio: "ruc",
  dirección: "direccion",
  teléfono: "telefono",
  email: "correo",
  sitio_web: "web",
  expediente_numero: "expediente",
  numero_expediente: "expediente",
  órgano: "juzgado",
  sede: "juzgado",
  ruc_cliente: "cliente_ruc",
  dni_cliente: "cliente_ruc",
};

export const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z_áéíóúñÁÉÍÓÚÑ]+)\s*\}\}/g;

function normalizeKey(raw: string) {
  const key = raw.trim().toLowerCase();
  return ALIASES[key] ?? key;
}

export function limaLongDate(date = new Date()) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function buildPlaceholderValues(input: {
  identity?: Partial<FirmIdentity> | null;
  firmName?: string;
  client?: Pick<Client, "name" | "taxId"> | null;
  matter?: Pick<Matter, "code" | "title" | "forum" | "counterparty" | "area" | "lawyer" | "client"> | null;
  userName?: string;
  date?: Date;
}): PlaceholderValues {
  const values: PlaceholderValues = { fecha: limaLongDate(input.date) };
  const identity = input.identity ?? {};
  const set = (key: string, value: string | undefined | null) => {
    const clean = (value ?? "").trim();
    if (clean) values[key] = clean;
  };
  set("estudio", identity.legalName || input.firmName);
  set("ruc", identity.ruc);
  set("direccion", identity.address);
  set("telefono", identity.phone);
  set("correo", identity.email);
  set("web", identity.website);
  set("cliente", input.client?.name || input.matter?.client);
  set("cliente_ruc", input.client?.taxId);
  set("expediente", input.matter?.code);
  set("caso", input.matter?.title);
  set("juzgado", input.matter?.forum);
  set("contraparte", input.matter?.counterparty);
  set("materia", input.matter?.area);
  set("abogado", input.matter?.lawyer || input.userName);
  return values;
}

export function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Reemplaza {{campo}} por su valor (escapado con `escape`). Los campos sin valor
 * y {{contenido}} quedan intactos.
 */
export function fillPlaceholders(text: string, values: PlaceholderValues, escape: (value: string) => string = (v) => v) {
  return text.replace(PLACEHOLDER_PATTERN, (whole, raw: string) => {
    const key = normalizeKey(raw);
    if (key === "contenido") return whole;
    const value = values[key];
    return value ? escape(value) : whole;
  });
}

/** Campos que siguen sin resolver en un texto (sin {{contenido}}). */
export function unresolvedPlaceholders(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(PLACEHOLDER_PATTERN)) {
    const key = normalizeKey(match[1]);
    if (key !== "contenido") found.add(key);
  }
  return [...found];
}

import { TEMPLATE_KIND_VALUES, type DocTemplateView, type TemplateKind } from "@/lib/identidad/types";
import { isOneOf, ValidationError } from "@/lib/validation";

export const TEMPLATE_FORMATS = ["docx", "pdf"] as const;

export function parseTemplateName(value: unknown, required: boolean): string | undefined {
  if (value === undefined || value === null) {
    if (required) throw new ValidationError("Indique el nombre de la plantilla.");
    return undefined;
  }
  const name = String(value).replace(/\s+/g, " ").trim().slice(0, 120);
  if (!name) throw new ValidationError("Indique el nombre de la plantilla.");
  return name;
}

export function parseTemplateKind(value: unknown, required: boolean): TemplateKind | undefined {
  if ((value === undefined || value === null || value === "") && !required) return undefined;
  if (!isOneOf(value, TEMPLATE_KIND_VALUES)) {
    throw new ValidationError("El tipo de plantilla no es válido.");
  }
  return value;
}

/** "" o null = de todo el estudio; undefined = sin cambio. */
export function parseTemplateClient(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 100) throw new ValidationError("Cliente no válido.");
  return value;
}

export function parseBool(value: unknown) {
  return value === true || value === "true" || value === "1" || value === "on";
}

/** Plantilla predeterminada de un tipo: primero la del cliente, luego la del estudio. */
export function pickDefault(templates: DocTemplateView[], kind: TemplateKind, clientId?: string | null) {
  const ofKind = templates.filter((item) => item.kind === kind);
  return (
    (clientId ? ofKind.find((item) => item.clientId === clientId && item.isDefault) : undefined) ??
    ofKind.find((item) => !item.clientId && item.isDefault) ??
    null
  );
}

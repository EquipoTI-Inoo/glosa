import type { ContractTemplate, TemplateVariable } from "@/lib/types";
import type { TemplateValues } from "@/lib/contracts/render";
import { isIsoDate, taxIdError } from "@/lib/forms/validate";

/** Mensaje de error por id de variable. Solo contiene variables con error. */
export type TemplateErrors = Record<string, string>;

type IdKind = "ruc" | "dni" | "ruc-o-dni";

/** Tipo de documento de identidad que espera la variable (por id o etiqueta). */
export function identityKind(variable: TemplateVariable): IdKind | null {
  const label = variable.label.toLowerCase();
  if (/ruc o dni/.test(label) || /_id$/.test(variable.id)) return "ruc-o-dni";
  if (/\bruc\b/.test(label) || /_ruc$/.test(variable.id)) return "ruc";
  if (/\bdni\b/.test(label) || /_dni$/.test(variable.id)) return "dni";
  return null;
}

/** Convierte "48,000.50" o "48000" en número; NaN si no es un número limpio. */
export function parseAmount(raw: string) {
  const clean = raw.trim().replace(/\s/g, "").replace(/,/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return Number.NaN;
  return Number(clean);
}

function numericError(variable: TemplateVariable, raw: string) {
  const value = parseAmount(raw);
  const label = variable.label.toLowerCase();
  if (!Number.isFinite(value)) return "Ingresa solo números (sin letras ni símbolos).";
  const isTerm = /plazo|meses|años|anios/.test(label);
  if (value <= 0) {
    if (isTerm) return "El plazo debe ser mayor que cero.";
    if (variable.type === "currency") return "El monto debe ser mayor que cero.";
    if (label.includes("%")) return "El porcentaje debe ser mayor que cero.";
    return "Ingresa un número mayor que cero.";
  }
  if (isTerm && !Number.isInteger(value)) return "Ingresa un número entero.";
  if (label.includes("%") && value > 100) return "El porcentaje no puede superar 100 %.";
  return null;
}

export function validateVariable(
  variable: TemplateVariable,
  raw: string | undefined,
  values: TemplateValues = {},
): string | null {
  const value = (raw ?? "").trim();
  if (!value) return variable.required ? "Este campo es obligatorio." : null;

  if (variable.type === "select") {
    const allowed = variable.options?.map((option) => option.value) ?? [];
    return allowed.length && !allowed.includes(value) ? "Selecciona una opción de la lista." : null;
  }

  if (variable.type === "number" || variable.type === "currency") return numericError(variable, value);

  if (variable.type === "date") {
    if (!isIsoDate(value)) return "Ingresa una fecha válida.";
    if (variable.id === "fin" && values.inicio && isIsoDate(values.inicio) && value <= values.inicio) {
      return "La fecha de término debe ser posterior a la fecha de inicio.";
    }
    return null;
  }

  const kind = identityKind(variable);
  if (kind) return taxIdError(value, kind, Boolean(variable.required));

  if (/[[\]{}]/.test(value)) return "Escribe el dato real; no uses corchetes ni llaves.";
  if (value.length < 2) return "Ingresa al menos 2 caracteres.";
  return null;
}

export function validateTemplate(template: ContractTemplate, values: TemplateValues): TemplateErrors {
  const errors: TemplateErrors = {};
  for (const variable of template.variables) {
    const message = validateVariable(variable, values[variable.id], values);
    if (message) errors[variable.id] = message;
  }
  return errors;
}

/** Etiquetas de las variables con error, en el orden de la plantilla. */
export function errorLabels(template: ContractTemplate, errors: TemplateErrors) {
  return template.variables.filter((variable) => errors[variable.id]).map((variable) => variable.label);
}

/**
 * Detecta en un texto ya generado restos que nunca deben salir del estudio:
 * marcadores [Etiqueta], tokens {{...}}, montos en cero o plazos negativos.
 */
export function unsafeDraftReasons(text: string): string[] {
  const reasons: string[] = [];
  if (/\{\{[^}]+\}\}/.test(text)) reasons.push("quedan variables sin reemplazar ({{…}})");
  if (/\[[^\]\n]*(—|razón social|RUC|DNI|nombre|Comitente|Locador|Arrendador|Arrendatario|Empleador|Trabajador|Parte)[^\]\n]*\]/i.test(text)) {
    reasons.push("quedan marcadores entre corchetes");
  }
  if (/(S\/|US\$)\s*0+(?:[.,]0+)?(?!\d|[.,]\d)/.test(text)) reasons.push("hay montos en cero");
  if (/(?:^|\s)-\d+(?:[.,]\d+)?\s*(meses|años|días|mes|año|día)\b/i.test(text)) reasons.push("hay plazos negativos");
  if (/RUC\s+(?!\d{11}\b)[A-Za-z0-9-]+/.test(text)) reasons.push("hay RUC con formato inválido");
  return reasons;
}

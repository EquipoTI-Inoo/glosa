/**
 * Validadores de formularios compartidos (mensajes en español).
 * Cada función devuelve el mensaje de error o null si el valor es válido.
 */

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

export function requiredText(value: string | undefined | null, message = "Este campo es obligatorio.") {
  return value?.trim() ? null : message;
}

export function minLength(value: string, min: number) {
  return value.trim().length >= min ? null : `Ingresa al menos ${min} caracteres.`;
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function emailError(value: string, required = false) {
  const clean = value.trim();
  if (!clean) return required ? "Ingresa un correo electrónico." : null;
  return isEmail(clean) ? null : "Ingresa un correo válido, por ejemplo nombre@estudio.pe.";
}

export function isRuc(value: string) {
  return /^\d{11}$/.test(value.trim());
}

export function isDni(value: string) {
  return /^\d{8}$/.test(value.trim());
}

/** RUC (11 dígitos) o DNI (8 dígitos). */
export function taxIdError(value: string, kind: "ruc" | "dni" | "ruc-o-dni", required = false) {
  const clean = value.trim();
  if (!clean) return required ? "Este campo es obligatorio." : null;
  if (kind === "ruc") return isRuc(clean) ? null : "El RUC debe tener exactamente 11 dígitos numéricos.";
  if (kind === "dni") return isDni(clean) ? null : "El DNI debe tener exactamente 8 dígitos numéricos.";
  return isRuc(clean) || isDni(clean)
    ? null
    : "Ingresa un RUC de 11 dígitos o un DNI de 8 dígitos (solo números).";
}

export function phoneError(value: string) {
  const clean = value.trim();
  if (!clean) return null;
  const digits = clean.replace(/\D/g, "");
  if (!/^[+\d\s()-]+$/.test(clean) || digits.length < 6 || digits.length > 15) {
    return "Ingresa un teléfono válido (solo números, espacios, + o guiones).";
  }
  return null;
}

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function dateError(value: string, required = true) {
  if (!value) return required ? "Selecciona una fecha." : null;
  return isIsoDate(value) ? null : "Ingresa una fecha válida.";
}

export function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function hasErrors(errors: Record<string, string | null | undefined>) {
  return Object.values(errors).some(Boolean);
}

/** Quita entradas nulas para guardar solo los mensajes reales. */
export function compactErrors<K extends string>(errors: Record<K, string | null | undefined>): FieldErrors<K> {
  const out: FieldErrors<K> = {};
  for (const key of Object.keys(errors) as K[]) {
    const message = errors[key];
    if (message) out[key] = message;
  }
  return out;
}

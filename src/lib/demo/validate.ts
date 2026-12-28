import { compactErrors, emailError, minLength, phoneError, requiredText, type FieldErrors } from "@/lib/forms/validate";

export type DemoField = "name" | "firm" | "email" | "message" | "phone" | "teamSize";

export const TEAM_SIZES = ["1 abogado", "2 a 10", "11 a 50", "Más de 50"] as const;
export const DEMO_SOURCES = ["web", "demo-page", "dialog", "blog"] as const;

export const DEMO_LIMITS = { name: 120, firm: 160, email: 200, message: 2000, phone: 30 } as const;

export type DemoInput = {
  name: string;
  firm: string;
  email: string;
  message: string;
  phone: string;
  teamSize: string;
  source: string;
  /** Honeypot: debe llegar vacío. */
  website: string;
};

const str = (value: unknown) => (typeof value === "string" ? value : "");

export function normalizeDemoInput(raw: unknown): DemoInput {
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const source = str(body.source).trim();
  return {
    name: str(body.name).trim(),
    firm: str(body.firm).trim(),
    email: str(body.email).trim().toLowerCase(),
    message: str(body.message).trim(),
    phone: str(body.phone).trim(),
    teamSize: str(body.teamSize).trim(),
    source: (DEMO_SOURCES as readonly string[]).includes(source) ? source : "web",
    website: str(body.website).trim(),
  };
}

function maxLength(value: string, max: number) {
  return value.length > max ? `Usa como máximo ${max} caracteres.` : null;
}

export function validateDemoInput(v: Pick<DemoInput, DemoField>): FieldErrors<DemoField> {
  return compactErrors<DemoField>({
    name: requiredText(v.name, "Ingresa tu nombre.") ?? minLength(v.name, 2) ?? maxLength(v.name, DEMO_LIMITS.name),
    firm: requiredText(v.firm, "Ingresa el nombre del estudio o la gerencia legal.") ?? maxLength(v.firm, DEMO_LIMITS.firm),
    email: emailError(v.email, true) ?? maxLength(v.email, DEMO_LIMITS.email),
    message:
      requiredText(v.message, "Cuéntanos brevemente qué necesitas.") ?? minLength(v.message, 10) ?? maxLength(v.message, DEMO_LIMITS.message),
    phone: phoneError(v.phone) ?? maxLength(v.phone, DEMO_LIMITS.phone),
    teamSize: v.teamSize && !(TEAM_SIZES as readonly string[]).includes(v.teamSize) ? "Selecciona un tamaño de equipo de la lista." : null,
  });
}
export const MAX_BODY_BYTES = 8 * 1024;

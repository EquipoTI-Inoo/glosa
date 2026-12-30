import { MAX_PASSWORD_LENGTH, verifyPasswordAsync } from "@/lib/auth/password";
import { hashToken, toPublicSession } from "@/lib/auth/server";
import { ROLE_LABELS, type Session } from "@/lib/auth/session";
import { getTwoFactorStatus } from "@/lib/auth/two-factor";
import { getStore } from "@/lib/db";
import type { UserRecord } from "@/lib/db/types";
import { isEmail } from "@/lib/forms/validate";

export const MAX_NAME_LENGTH = 120;
export const MAX_JOB_TITLE_LENGTH = 120;
export const MAX_EMAIL_LENGTH = 254;

/** Igual que el alta de usuarios y el login: sin espacios y en minúsculas. */
export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export async function buildProfile(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    jobTitle: user.jobTitle ?? null,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    firm: user.firmName,
    twoFactor: await getTwoFactorStatus(user.id),
  };
}

export type Profile = Awaited<ReturnType<typeof buildProfile>>;

type Failure = { ok: false; error: string; status: 400 | 404 | 409 };

/** Solo nombre y cargo: rol, estudio y estado los gestiona un administrador. */
export async function updateOwnProfile(
  session: Session,
  input: { name: unknown; jobTitle: unknown },
): Promise<Failure | { ok: true; profile: Profile; session: Session }> {
  if (typeof input.name !== "string") return { ok: false, error: "Ingresa tu nombre.", status: 400 };
  const name = input.name.replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, error: "Ingresa tu nombre completo.", status: 400 };
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `El nombre no puede superar ${MAX_NAME_LENGTH} caracteres.`, status: 400 };
  }
  if (input.jobTitle !== undefined && input.jobTitle !== null && typeof input.jobTitle !== "string") {
    return { ok: false, error: "El cargo debe ser texto.", status: 400 };
  }
  const jobTitle = typeof input.jobTitle === "string" ? input.jobTitle.replace(/\s+/g, " ").trim() : "";
  if (jobTitle.length > MAX_JOB_TITLE_LENGTH) {
    return { ok: false, error: `El cargo no puede superar ${MAX_JOB_TITLE_LENGTH} caracteres.`, status: 400 };
  }
  const user = await getStore().updateUserProfile(session.id, { name, jobTitle: jobTitle || null });
  if (!user || user.active === false) return { ok: false, error: "Usuario no encontrado.", status: 404 };
  return { ok: true, profile: await buildProfile(user), session: toPublicSession(user) };
}

/**
 * Cambio de correo. Como el sistema no envía correos, se aplica en cuanto se
 * verifica la contraseña actual (pendiente: confirmación por enlace al nuevo correo).
 * Cierra las demás sesiones del usuario y conserva la actual.
 */
export async function changeOwnEmail(
  session: Session,
  input: { currentPassword: string; newEmail: string; currentToken?: string },
): Promise<Failure | { ok: true; profile: Profile; session: Session }> {
  const email = normalizeEmail(input.newEmail);
  if (!email) return { ok: false, error: "Ingresa el nuevo correo.", status: 400 };
  if (email.length > MAX_EMAIL_LENGTH || !isEmail(email)) {
    return { ok: false, error: "Ingresa un correo válido, por ejemplo nombre@estudio.pe.", status: 400 };
  }
  if (!input.currentPassword) return { ok: false, error: "Ingresa tu contraseña actual.", status: 400 };
  if (input.currentPassword.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "La contraseña actual no es correcta.", status: 400 };
  }
  const store = getStore();
  const user = await store.findUserById(session.id);
  if (!user || user.active === false) return { ok: false, error: "Usuario no encontrado.", status: 404 };
  if (!(await verifyPasswordAsync(input.currentPassword, user.passwordHash))) {
    return { ok: false, error: "La contraseña actual no es correcta.", status: 400 };
  }
  if (normalizeEmail(user.email) === email) {
    return { ok: false, error: "El nuevo correo es igual al actual.", status: 400 };
  }
  const result = await store.updateUserEmail(user.id, email);
  if (result === "conflict") return { ok: false, error: "Ya existe un usuario con ese correo.", status: 409 };
  if (result === "not_found") return { ok: false, error: "Usuario no encontrado.", status: 404 };
  await store.deleteUserSessions(user.id, input.currentToken ? hashToken(input.currentToken) : undefined);
  const updated = await store.findUserById(user.id);
  if (!updated) return { ok: false, error: "Usuario no encontrado.", status: 404 };
  return { ok: true, profile: await buildProfile(updated), session: toPublicSession(updated) };
}

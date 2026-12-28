import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { getStore } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { authenticate } from "@/lib/auth/login";
import {
  MIN_PASSWORD_LENGTH,
  ROLE_LABELS,
  SESSION_COOKIE,
  canCreateUsers,
  type RoleId,
  type Session,
} from "@/lib/auth/session";
import type { UserRecord } from "@/lib/db/types";
import { authSecret, ConfigError } from "@/lib/runtime";

const SESSION_DAYS = 14;

/** HMAC del token con AUTH_SECRET. En la base solo se guarda este hash. */
export function hashToken(token: string) {
  return createHmac("sha256", authSecret()).update(token).digest("hex");
}

function cookieSecure() {
  return process.env.NODE_ENV === "production";
}

export function sessionCookieOptions(maxAge = SESSION_DAYS * 24 * 60 * 60) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge,
  };
}

/** Rol y estudio salen siempre del registro almacenado del usuario, nunca del cliente. */
export function toPublicSession(user: UserRecord): Session {
  return {
    id: user.id,
    firmId: user.firmId,
    email: user.email,
    name: user.name,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    firm: user.firmName,
  };
}

export async function createLoginSession(user: UserRecord) {
  const token = randomBytes(32).toString("hex");
  await getStore().createSession({
    id: `ses-${randomBytes(8).toString("hex")}`,
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
  });
  return { token, session: toPublicSession(user) };
}

export async function destroyLoginSession(token: string | undefined) {
  if (!token) return;
  await getStore().deleteSessionByTokenHash(hashToken(token));
}

/**
 * Busca la sesión por el hash del token en el almacén (memoria o PostgreSQL).
 * No hay sesiones "firmadas" autocontenidas: un token que no esté en el
 * almacén se rechaza aunque esté bien formado.
 */
export async function readSessionFromToken(token: string | undefined): Promise<Session | null> {
  if (!token || token.length > 256) return null;
  const found = await getStore().findSessionByTokenHash(hashToken(token));
  return found ? toPublicSession(found.user) : null;
}

export async function getRequestSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value;
}

export async function getRequestSession(): Promise<Session | null> {
  return readSessionFromToken(await getRequestSessionToken());
}

function configErrorResponse(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof ConfigError) {
    console.error(`[LexIA] ${error.message}`);
    return Response.json(
      { error: "El servidor no está configurado correctamente. Contacte al administrador." },
      { status: 503 },
    );
  }
  throw error;
}

export async function requireSession() {
  let session: Session | null;
  try {
    session = await getRequestSession();
  } catch (error) {
    return { session: null, error: configErrorResponse(error) };
  }
  if (!session) {
    return { session: null, error: Response.json({ error: "Debe iniciar sesión." }, { status: 401 }) };
  }
  return { session, error: null };
}

export function forbidden(message: string) {
  return Response.json({ error: message }, { status: 403 });
}

export { authenticate, configErrorResponse };

export const ROLE_VALUES: RoleId[] = ["admin", "socio", "abogado", "practicante"];

/**
 * Alta de usuarios. Solo un administrador autenticado puede crear usuarios, y
 * siempre en su propio estudio. El primer administrador se crea con
 * `npm run db:bootstrap`, nunca desde esta ruta.
 */
export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
  role: RoleId;
  actor: Session | null;
}) {
  if (!input.actor) {
    return { error: "Debe iniciar sesión como administrador para registrar usuarios.", status: 401 as const };
  }
  if (!canCreateUsers(input.actor.role)) {
    return { error: "Solo un administrador puede registrar usuarios.", status: 403 as const };
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      status: 400 as const,
    };
  }
  const store = getStore();
  const email = input.email.trim().toLowerCase();
  const existing = await store.findUserByEmail(email);
  if (existing) return { error: "Ya existe un usuario con ese correo.", status: 409 as const };
  const user = await store.createUser({
    id: `usr-${randomBytes(6).toString("hex")}`,
    firmId: input.actor.firmId,
    email,
    name: input.name.trim(),
    role: input.role,
    passwordHash: hashPassword(input.password),
  });
  return { user, status: 201 as const };
}

export async function changePassword(input: {
  session: Session;
  currentPassword: string;
  newPassword: string;
  currentToken?: string;
}) {
  const store = getStore();
  const user = await store.findUserById(input.session.id);
  if (!user) return { error: "Usuario no encontrado.", status: 404 as const };
  if (!verifyPassword(input.currentPassword, user.passwordHash)) {
    return { error: "La contraseña actual no es correcta.", status: 400 as const };
  }
  if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      status: 400 as const,
    };
  }
  if (input.newPassword === input.currentPassword) {
    return { error: "La nueva contraseña debe ser distinta de la actual.", status: 400 as const };
  }
  await store.updateUserPassword(user.id, hashPassword(input.newPassword));
  // Cierra las demás sesiones abiertas del usuario y conserva la actual.
  await store.deleteUserSessions(user.id, input.currentToken ? hashToken(input.currentToken) : undefined);
  return { ok: true as const, status: 200 as const };
}

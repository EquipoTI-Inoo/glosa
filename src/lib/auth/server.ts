import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getStore, isDatabaseConfigured } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { authenticate } from "@/lib/auth/login";
import {
  ROLE_LABELS,
  SESSION_COOKIE,
  canManageUsers,
  type RoleId,
  type Session,
} from "@/lib/auth/session";
import type { UserRecord } from "@/lib/db/types";

const SESSION_DAYS = 14;

function authSecret() {
  return process.env.AUTH_SECRET?.trim() || "lexia-dev-auth-secret";
}

function hashToken(token: string) {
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

export function toPublicSession(user: UserRecord): Session {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    firm: user.firmName,
  };
}

function signFallbackSession(session: Session) {
  const payload = Buffer.from(JSON.stringify({ ...session, exp: Date.now() + SESSION_DAYS * 86400000 })).toString(
    "base64url",
  );
  const signature = createHmac("sha256", authSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function readFallbackSession(token: string): Session | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", authSecret()).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session & { exp?: number };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      roleLabel: parsed.roleLabel,
      firm: parsed.firm,
    };
  } catch {
    return null;
  }
}

export async function createLoginSession(user: UserRecord) {
  const publicSession = toPublicSession(user);
  if (isDatabaseConfigured()) {
    const token = randomBytes(32).toString("hex");
    await getStore().createSession({
      id: `ses-${randomBytes(8).toString("hex")}`,
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
    });
    return { token, session: publicSession };
  }

  const store = getStore();
  const token = randomBytes(32).toString("hex");
  await store.createSession({
    id: `ses-${randomBytes(8).toString("hex")}`,
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
  });
  return { token: `${token}.${signFallbackSession(publicSession)}`, session: publicSession };
}

export async function destroyLoginSession(token: string | undefined) {
  if (!token) return;
  const raw = token.includes(".") && !isDatabaseConfigured() ? token.split(".")[0] : token;
  await getStore().deleteSessionByTokenHash(hashToken(raw));
}

export async function readSessionFromToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  if (isDatabaseConfigured()) {
    const found = await getStore().findSessionByTokenHash(hashToken(token));
    return found ? toPublicSession(found.user) : null;
  }

  const [raw, ...rest] = token.split(".");
  if (rest.length) {
    const fallback = readFallbackSession(rest.join("."));
    if (fallback) return fallback;
  }
  const found = await getStore().findSessionByTokenHash(hashToken(raw));
  return found ? toPublicSession(found.user) : null;
}

export async function getRequestSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  return readSessionFromToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function requireSession() {
  const session = await getRequestSession();
  if (!session) {
    return { session: null, error: Response.json({ error: "Debe iniciar sesión." }, { status: 401 }) };
  }
  return { session, error: null };
}

export { authenticate };

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
  role: RoleId;
  actor: Session | null;
}) {
  const store = getStore();
  const count = await store.countUsers();
  if (count > 0) {
    if (!input.actor || !canManageUsers(input.actor.role)) {
      return { error: "Solo un administrador o socio puede registrar usuarios.", status: 403 as const };
    }
  }
  const existing = await store.findUserByEmail(input.email);
  if (existing) return { error: "Ya existe un usuario con ese correo.", status: 409 as const };
  if (input.password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres.", status: 400 as const };
  }
  const firmId = (await store.findUserByEmail(input.actor?.email ?? ""))?.firmId ?? "firm-vargas";
  const user = await store.createUser({
    id: `usr-${randomBytes(6).toString("hex")}`,
    firmId,
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    role: count === 0 ? "admin" : input.role,
    passwordHash: hashPassword(input.password),
  });
  return { user, status: 201 as const };
}

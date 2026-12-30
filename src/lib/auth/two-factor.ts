import { randomBytes } from "node:crypto";
import { verifyPasswordAsync, MAX_PASSWORD_LENGTH } from "@/lib/auth/password";
import { RateLimiter, LOGIN_WINDOW_MS } from "@/lib/auth/rate-limit";
import { hashToken } from "@/lib/auth/server";
import type { Session } from "@/lib/auth/session";
import {
  TOTP_PENDING_TTL_MS,
  decryptTotpSecret,
  encryptTotpSecret,
  formatManualKey,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  looksLikeRecoveryCode,
  looksLikeTotpCode,
  totpQrDataUrl,
  verifyTotpCode,
} from "@/lib/auth/totp";
import { getStore } from "@/lib/db";
import type { RecoveryCodeRecord } from "@/lib/db/types";
import { jsonError } from "@/lib/http";

// ─── Límites de intentos ───────────────────────────────────────────────────

/** Segundo paso del login, por usuario (sobrevive a reiniciar el login con la contraseña). */
export const twoFactorLoginLimiter = new RateLimiter(10, LOGIN_WINDOW_MS);
/** Segundo paso del login, por IP. */
export const twoFactorIpLimiter = new RateLimiter(30, LOGIN_WINDOW_MS);
/** Verificaciones de contraseña o código desde /perfil (correo, 2FA), por usuario. */
export const profileVerifyLimiter = new RateLimiter(8, LOGIN_WINDOW_MS);

export function tooManyAttempts(retryAfterSeconds: number, what = "intentos") {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return jsonError(
    `Demasiados ${what}. Espere ${minutes} minuto${minutes === 1 ? "" : "s"} e inténtelo de nuevo.`,
    429,
    { "Retry-After": String(retryAfterSeconds) },
  );
}

// ─── Desafío del segundo paso del login ────────────────────────────────────

export const LOGIN_CHALLENGE_COOKIE = "lexia_2fa";
export const LOGIN_CHALLENGE_TTL_SECONDS = 5 * 60;
export const MAX_CHALLENGE_ATTEMPTS = 5;

export function challengeCookieOptions(maxAge = LOGIN_CHALLENGE_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge,
  };
}

/**
 * Tras validar la contraseña de un usuario con 2FA, se emite un desafío de un
 * solo uso y corta duración. El token viaja en una cookie httpOnly; en el
 * almacén solo queda su HMAC. No es una sesión: no da acceso a nada más que a
 * /api/auth/two-factor.
 */
export async function issueLoginChallenge(userId: string) {
  const store = getStore();
  await store.deleteUserLoginChallenges(userId);
  const token = randomBytes(32).toString("hex");
  await store.createLoginChallenge({
    id: `chl-${randomBytes(8).toString("hex")}`,
    userId,
    tokenHash: hashToken(token),
    attempts: 0,
    expiresAt: new Date(Date.now() + LOGIN_CHALLENGE_TTL_SECONDS * 1000).toISOString(),
  });
  return token;
}

export async function findLoginChallenge(token: string | undefined) {
  if (!token || token.length > 256) return null;
  return getStore().findLoginChallenge(hashToken(token));
}

// ─── Verificación de códigos ───────────────────────────────────────────────

export type SecondFactorResult = { ok: true; method: "totp" | "recovery" } | { ok: false };

/**
 * Acepta un código TOTP de 6 dígitos (con anti-replay: un mismo código no se
 * acepta dos veces) o un código de recuperación (queda invalidado al usarse).
 */
export async function verifySecondFactor(userId: string, rawCode: string): Promise<SecondFactorResult> {
  const code = rawCode.trim();
  if (!code || code.length > 32) return { ok: false };
  const store = getStore();
  const totp = await store.getUserTotp(userId);
  if (!totp?.secretEnc || !totp.enabledAt) return { ok: false };

  if (looksLikeTotpCode(code)) {
    const secret = decryptTotpSecret(totp.secretEnc);
    if (!secret) {
      console.error("[LexIA] No se pudo descifrar un secreto TOTP (¿cambió TOTP_ENCRYPTION_KEY o AUTH_SECRET?).");
      return { ok: false };
    }
    const step = verifyTotpCode(secret, code, { afterStep: totp.lastStep });
    if (step === null) return { ok: false };
    // Reclamo atómico del paso: si dos peticiones usan el mismo código a la vez, solo una gana.
    return (await store.claimTotpStep(userId, step)) ? { ok: true, method: "totp" } : { ok: false };
  }

  if (looksLikeRecoveryCode(code)) {
    return (await store.consumeRecoveryCode(userId, hashRecoveryCode(code))) ? { ok: true, method: "recovery" } : { ok: false };
  }
  return { ok: false };
}

function newRecoveryCodes() {
  const codes = generateRecoveryCodes();
  const records: RecoveryCodeRecord[] = codes.map((code) => ({
    id: `rc-${randomBytes(8).toString("hex")}`,
    codeHash: hashRecoveryCode(code),
  }));
  return { codes, records };
}

type Failure = { ok: false; error: string; status: 400 | 401 | 404 | 409 };
type Ok<T> = { ok: true } & T;

async function checkPassword(userId: string, password: string): Promise<Failure | null> {
  if (!password) return { ok: false, error: "Ingresa tu contraseña actual.", status: 400 };
  if (password.length > MAX_PASSWORD_LENGTH) return { ok: false, error: "La contraseña actual no es correcta.", status: 400 };
  const user = await getStore().findUserById(userId);
  if (!user || user.active === false) return { ok: false, error: "Usuario no encontrado.", status: 404 };
  if (!(await verifyPasswordAsync(password, user.passwordHash))) {
    return { ok: false, error: "La contraseña actual no es correcta.", status: 400 };
  }
  return null;
}

// ─── Estado y gestión desde /perfil ────────────────────────────────────────

export async function getTwoFactorStatus(userId: string) {
  const store = getStore();
  const totp = await store.getUserTotp(userId);
  const enabled = Boolean(totp?.secretEnc && totp.enabledAt);
  return {
    enabled,
    enabledAt: enabled ? (totp?.enabledAt ?? null) : null,
    recoveryCodesRemaining: enabled ? await store.countRecoveryCodes(userId) : 0,
  };
}

/** Paso 1 de la activación: pide la contraseña, genera un secreto pendiente y devuelve QR + clave manual. */
export async function startTotpSetup(
  session: Session,
  password: string,
): Promise<Failure | Ok<{ qrDataUrl: string; manualKey: string }>> {
  const status = await getTwoFactorStatus(session.id);
  if (status.enabled) return { ok: false, error: "La verificación en dos pasos ya está activa.", status: 409 };
  const failure = await checkPassword(session.id, password);
  if (failure) return failure;
  const secret = generateTotpSecret();
  await getStore().setUserTotpPending(session.id, encryptTotpSecret(secret));
  const label = `${session.email}`;
  return { ok: true, qrDataUrl: await totpQrDataUrl(secret, label), manualKey: formatManualKey(secret) };
}

/**
 * Paso 2: confirma con un código de la app. Activa el 2FA, genera los códigos de
 * recuperación (se devuelven una sola vez) y cierra las demás sesiones del usuario
 * y sus tokens de la extensión, que se abrieron sin segundo paso.
 */
export async function confirmTotpSetup(
  session: Session,
  code: string,
  currentToken?: string,
): Promise<Failure | Ok<{ recoveryCodes: string[] }>> {
  const store = getStore();
  const totp = await store.getUserTotp(session.id);
  if (!totp) return { ok: false, error: "Usuario no encontrado.", status: 404 };
  if (totp.secretEnc && totp.enabledAt) {
    return { ok: false, error: "La verificación en dos pasos ya está activa.", status: 409 };
  }
  const pendingAge = totp.pendingCreatedAt ? Date.now() - new Date(totp.pendingCreatedAt).getTime() : Infinity;
  const secret = pendingAge <= TOTP_PENDING_TTL_MS ? decryptTotpSecret(totp.pendingSecretEnc) : null;
  if (!secret) {
    return { ok: false, error: "La configuración caducó. Vuelve a empezar para generar un nuevo código QR.", status: 400 };
  }
  const step = verifyTotpCode(secret, code);
  if (step === null) {
    return { ok: false, error: "El código no es válido. Revisa la hora del teléfono y prueba con el código actual.", status: 400 };
  }
  const { codes, records } = newRecoveryCodes();
  await store.enableUserTotp(session.id, encryptTotpSecret(secret), step, records);
  await Promise.all([
    store.deleteUserSessions(session.id, currentToken ? hashToken(currentToken) : undefined),
    store.revokeAllUserExtensionTokens(session.id),
  ]);
  return { ok: true, recoveryCodes: codes };
}

export async function disableTotp(session: Session, password: string, code: string): Promise<Failure | Ok<object>> {
  const status = await getTwoFactorStatus(session.id);
  if (!status.enabled) return { ok: false, error: "La verificación en dos pasos no está activa.", status: 409 };
  const failure = await checkPassword(session.id, password);
  if (failure) return failure;
  if (!code.trim()) return { ok: false, error: "Ingresa un código de la app o un código de recuperación.", status: 400 };
  const verified = await verifySecondFactor(session.id, code);
  if (!verified.ok) return { ok: false, error: "El código no es válido o ya se usó.", status: 400 };
  await getStore().disableUserTotp(session.id);
  return { ok: true };
}

export async function regenerateRecoveryCodes(
  session: Session,
  password: string,
): Promise<Failure | Ok<{ recoveryCodes: string[] }>> {
  const status = await getTwoFactorStatus(session.id);
  if (!status.enabled) return { ok: false, error: "La verificación en dos pasos no está activa.", status: 409 };
  const failure = await checkPassword(session.id, password);
  if (failure) return failure;
  const { codes, records } = newRecoveryCodes();
  await getStore().replaceRecoveryCodes(session.id, records);
  return { ok: true, recoveryCodes: codes };
}

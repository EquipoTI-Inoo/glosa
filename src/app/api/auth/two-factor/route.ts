import { cookies } from "next/headers";
import { clientIp } from "@/lib/auth/rate-limit";
import { createLoginSession, sessionCookieOptions } from "@/lib/auth/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import {
  LOGIN_CHALLENGE_COOKIE,
  MAX_CHALLENGE_ATTEMPTS,
  challengeCookieOptions,
  findLoginChallenge,
  tooManyAttempts,
  twoFactorIpLimiter,
  twoFactorLoginLimiter,
  verifySecondFactor,
} from "@/lib/auth/two-factor";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError, verifySameOrigin } from "@/lib/http";
import { readJson } from "@/lib/validation";

const EXPIRED = "La verificación caducó. Vuelve a ingresar tu correo y contraseña.";

/**
 * Segundo paso del login: canjea el desafío (cookie httpOnly emitida por
 * /api/auth/login) y un código TOTP o de recuperación por la sesión completa.
 */
export async function POST(request: Request) {
  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const cookieStore = await cookies();
  const clearChallenge = () => cookieStore.set(LOGIN_CHALLENGE_COOKIE, "", challengeCookieOptions(0));

  const ipLimit = twoFactorIpLimiter.hit(clientIp(request));
  if (!ipLimit.allowed) return tooManyAttempts(ipLimit.retryAfterSeconds, "intentos de verificación");

  try {
    const challenge = await findLoginChallenge(cookieStore.get(LOGIN_CHALLENGE_COOKIE)?.value);
    if (!challenge) {
      clearChallenge();
      return jsonError(EXPIRED, 401);
    }
    const userLimit = twoFactorLoginLimiter.hit(challenge.userId);
    if (!userLimit.allowed) return tooManyAttempts(userLimit.retryAfterSeconds, "intentos de verificación");

    const store = getStore();
    const attempts = await store.incrementLoginChallengeAttempts(challenge.id);
    if (attempts > MAX_CHALLENGE_ATTEMPTS) {
      await store.deleteLoginChallenge(challenge.id);
      clearChallenge();
      return jsonError("Demasiados códigos incorrectos. Vuelve a ingresar tu correo y contraseña.", 401);
    }

    const body = await readJson(request).catch(() => ({}) as Record<string, unknown>);
    const code = typeof body.code === "string" ? body.code : "";
    if (!code.trim()) return jsonError("Ingresa el código de tu app o un código de recuperación.", 400);

    const user = await store.findUserById(challenge.userId);
    if (!user || user.active === false) {
      await store.deleteLoginChallenge(challenge.id);
      clearChallenge();
      return jsonError(EXPIRED, 401);
    }

    const result = await verifySecondFactor(user.id, code);
    if (!result.ok) return jsonError("El código no es válido o ya se usó.", 401);

    // Desafío de un solo uso: se borra antes de crear la sesión.
    await store.deleteLoginChallenge(challenge.id);
    clearChallenge();
    twoFactorLoginLimiter.reset(user.id);
    const { token, session } = await createLoginSession(user);
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
    const remaining = result.method === "recovery" ? await store.countRecoveryCodes(user.id) : undefined;
    return Response.json(
      { session, method: result.method, recoveryCodesRemaining: remaining },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo verificar el código.");
  }
}

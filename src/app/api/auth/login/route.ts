import { cookies } from "next/headers";
import { MAX_PASSWORD_LENGTH } from "@/lib/auth/password";
import { authenticate, createLoginSession, sessionCookieOptions } from "@/lib/auth/server";
import { loginEmailLimiter, loginKey, loginLimiter } from "@/lib/auth/rate-limit";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { errorResponse, jsonError, verifySameOrigin } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function POST(request: Request) {
  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  let body: { email?: unknown; password?: unknown };
  try {
    body = await readJson(request);
  } catch {
    body = {};
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return jsonError("Ingresa tu correo corporativo y contraseña.", 400);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return jsonError("Correo o contraseña incorrectos.", 401);
  }

  const key = loginKey(request, email);
  const emailKey = email.toLowerCase();
  const limit = loginLimiter.hit(key);
  const emailLimit = loginEmailLimiter.hit(emailKey);
  if (!limit.allowed || !emailLimit.allowed) {
    const retryAfter = Math.max(limit.retryAfterSeconds, emailLimit.retryAfterSeconds);
    const minutes = Math.ceil(retryAfter / 60);
    return jsonError(
      `Demasiados intentos de inicio de sesión. Espere ${minutes} minuto${minutes === 1 ? "" : "s"} e inténtelo de nuevo.`,
      429,
      { "Retry-After": String(retryAfter) },
    );
  }

  try {
    const user = await authenticate(email, password);
    if (!user) return jsonError("Correo o contraseña incorrectos.", 401);
    loginLimiter.reset(key);
    loginEmailLimiter.reset(emailKey);
    const { token, session } = await createLoginSession(user);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
    return Response.json({ session });
  } catch (error) {
    return errorResponse(error, "No se pudo iniciar sesión.");
  }
}

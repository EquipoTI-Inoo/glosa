import { cookies } from "next/headers";
import { authenticate, createLoginSession, sessionCookieOptions } from "@/lib/auth/server";
import { loginKey, loginLimiter } from "@/lib/auth/rate-limit";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { errorResponse, jsonError } from "@/lib/http";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return jsonError("Ingresa tu correo corporativo y contraseña.", 400);
  }

  const key = loginKey(request, email);
  const limit = loginLimiter.hit(key);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return jsonError(
      `Demasiados intentos de inicio de sesión. Espere ${minutes} minuto${minutes === 1 ? "" : "s"} e inténtelo de nuevo.`,
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  try {
    const user = await authenticate(email, password);
    if (!user) return jsonError("Correo o contraseña incorrectos.", 401);
    loginLimiter.reset(key);
    const { token, session } = await createLoginSession(user);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
    return Response.json({ session });
  } catch (error) {
    return errorResponse(error, "No se pudo iniciar sesión.");
  }
}

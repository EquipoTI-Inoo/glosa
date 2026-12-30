import { requireSession } from "@/lib/auth/server";
import { disableTotp, profileVerifyLimiter, tooManyAttempts } from "@/lib/auth/two-factor";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

/** Desactiva el 2FA: exige la contraseña actual y un código TOTP o de recuperación. */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const limit = profileVerifyLimiter.hit(auth.session.id);
  if (!limit.allowed) return tooManyAttempts(limit.retryAfterSeconds);
  try {
    const body = await readJson(request);
    const result = await disableTotp(
      auth.session,
      typeof body.currentPassword === "string" ? body.currentPassword : "",
      typeof body.code === "string" ? body.code : "",
    );
    if (!result.ok) return jsonError(result.error, result.status);
    profileVerifyLimiter.reset(auth.session.id);
    return Response.json({ ok: true, message: "Verificación en dos pasos desactivada." });
  } catch (error) {
    return errorResponse(error, "No se pudo desactivar la verificación en dos pasos.");
  }
}

import { requireSession } from "@/lib/auth/server";
import { profileVerifyLimiter, regenerateRecoveryCodes, tooManyAttempts } from "@/lib/auth/two-factor";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

/** Genera códigos de recuperación nuevos (invalida los anteriores). Exige la contraseña actual. */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const limit = profileVerifyLimiter.hit(auth.session.id);
  if (!limit.allowed) return tooManyAttempts(limit.retryAfterSeconds);
  try {
    const body = await readJson(request);
    const result = await regenerateRecoveryCodes(
      auth.session,
      typeof body.currentPassword === "string" ? body.currentPassword : "",
    );
    if (!result.ok) return jsonError(result.error, result.status);
    profileVerifyLimiter.reset(auth.session.id);
    return Response.json(
      { recoveryCodes: result.recoveryCodes, message: "Códigos nuevos generados. Los anteriores ya no sirven." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudieron generar los códigos.");
  }
}

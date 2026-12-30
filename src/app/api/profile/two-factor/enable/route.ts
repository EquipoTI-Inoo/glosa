import { getRequestSessionToken, requireSession } from "@/lib/auth/server";
import { confirmTotpSetup, profileVerifyLimiter, tooManyAttempts } from "@/lib/auth/two-factor";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

/** Confirma el primer código y activa el 2FA. Los códigos de recuperación se devuelven solo aquí. */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const limit = profileVerifyLimiter.hit(auth.session.id);
  if (!limit.allowed) return tooManyAttempts(limit.retryAfterSeconds);
  try {
    const body = await readJson(request);
    const code = typeof body.code === "string" ? body.code : "";
    if (!code.trim()) return jsonError("Ingresa el código de 6 dígitos de tu app.", 400);
    const result = await confirmTotpSetup(auth.session, code, await getRequestSessionToken());
    if (!result.ok) return jsonError(result.error, result.status);
    profileVerifyLimiter.reset(auth.session.id);
    return Response.json(
      {
        recoveryCodes: result.recoveryCodes,
        message: "Verificación en dos pasos activada. Se cerraron tus demás sesiones y los tokens de la extensión.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo activar la verificación en dos pasos.");
  }
}

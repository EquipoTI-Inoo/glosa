import { requireSession } from "@/lib/auth/server";
import { profileVerifyLimiter, startTotpSetup, tooManyAttempts } from "@/lib/auth/two-factor";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

/** Inicia la activación: verifica la contraseña y devuelve el QR (data URL) y la clave manual. */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const limit = profileVerifyLimiter.hit(auth.session.id);
  if (!limit.allowed) return tooManyAttempts(limit.retryAfterSeconds);
  try {
    const body = await readJson(request);
    const password = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const result = await startTotpSetup(auth.session, password);
    if (!result.ok) return jsonError(result.error, result.status);
    return Response.json(
      { qrDataUrl: result.qrDataUrl, manualKey: result.manualKey },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo iniciar la configuración.");
  }
}

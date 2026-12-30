import { changeOwnEmail } from "@/lib/auth/profile";
import { getRequestSessionToken, requireSession } from "@/lib/auth/server";
import { profileVerifyLimiter, tooManyAttempts } from "@/lib/auth/two-factor";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const limit = profileVerifyLimiter.hit(auth.session.id);
  if (!limit.allowed) return tooManyAttempts(limit.retryAfterSeconds);
  try {
    const body = await readJson(request);
    const result = await changeOwnEmail(auth.session, {
      currentPassword: typeof body.currentPassword === "string" ? body.currentPassword : "",
      newEmail: typeof body.newEmail === "string" ? body.newEmail : "",
      currentToken: await getRequestSessionToken(),
    });
    if (!result.ok) return jsonError(result.error, result.status);
    profileVerifyLimiter.reset(auth.session.id);
    return Response.json(
      {
        profile: result.profile,
        session: result.session,
        message: "Correo actualizado. Úsalo para iniciar sesión. Se cerraron tus demás sesiones abiertas.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo cambiar el correo.");
  }
}

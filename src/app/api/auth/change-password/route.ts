import { passwordChangeLimiter } from "@/lib/auth/rate-limit";
import { changePassword, getRequestSessionToken, requireSession } from "@/lib/auth/server";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;

  const limit = passwordChangeLimiter.hit(auth.session.id);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return jsonError(
      `Demasiados intentos de cambio de contraseña. Espere ${minutes} minuto${minutes === 1 ? "" : "s"} e inténtelo de nuevo.`,
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  try {
    const body = await readJson(request);
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (!currentPassword || !newPassword) {
      return jsonError("Indique la contraseña actual y la nueva.", 400);
    }
    const result = await changePassword({
      session: auth.session,
      currentPassword,
      newPassword,
      currentToken: await getRequestSessionToken(),
    });
    if (result.error) return jsonError(result.error, result.status);
    passwordChangeLimiter.reset(auth.session.id);
    return Response.json({
      ok: true,
      message: "Contraseña actualizada. Se cerraron las demás sesiones abiertas y tokens de extensión.",
    });
  } catch (error) {
    return errorResponse(error, "No se pudo cambiar la contraseña.");
  }
}

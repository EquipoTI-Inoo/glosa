import { changePassword, getRequestSessionToken, requireSession } from "@/lib/auth/server";
import { errorResponse, jsonError } from "@/lib/http";

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const body = (await request.json().catch(() => ({}))) as { currentPassword?: unknown; newPassword?: unknown };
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
    return Response.json({ ok: true, message: "Contraseña actualizada. Se cerraron las demás sesiones abiertas." });
  } catch (error) {
    return errorResponse(error, "No se pudo cambiar la contraseña.");
  }
}

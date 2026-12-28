import { ROLE_VALUES, getRequestSession, registerUser } from "@/lib/auth/server";
import type { RoleId } from "@/lib/auth/session";
import { errorResponse, jsonError, verifySameOrigin } from "@/lib/http";
import { readJson } from "@/lib/validation";

/**
 * Alta de usuarios: solo un administrador autenticado, en su propio estudio.
 * El primer administrador se crea con `npm run db:bootstrap`.
 */
export async function POST(request: Request) {
  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  try {
    const actor = await getRequestSession();
    if (!actor) return jsonError("Debe iniciar sesión como administrador para registrar usuarios.", 401);

    const body = await readJson(request);
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!email || !password || !name) return jsonError("Complete nombre, correo y contraseña.", 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("El correo no es válido.", 400);
    if (body.role !== undefined && !ROLE_VALUES.includes(body.role as RoleId)) {
      return jsonError(`El rol no es válido. Valores permitidos: ${ROLE_VALUES.join(", ")}.`, 400);
    }
    const role = (body.role as RoleId | undefined) ?? "abogado";

    const result = await registerUser({ email, password, name, role, actor });
    if (result.error || !result.user) return jsonError(result.error ?? "No se pudo registrar el usuario.", result.status);
    return Response.json(
      {
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
          active: result.user.active !== false,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo registrar el usuario.");
  }
}

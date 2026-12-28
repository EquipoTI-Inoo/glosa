import { hashPasswordAsync, MAX_PASSWORD_LENGTH } from "@/lib/auth/password";
import { forbidden, requireSession, ROLE_VALUES } from "@/lib/auth/server";
import { canCreateUsers, MIN_PASSWORD_LENGTH, ROLE_LABELS, type RoleId } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { optionalText, readJson } from "@/lib/validation";

export async function PATCH(request: Request, ctx: RouteContext<"/api/users/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canCreateUsers(auth.session.role)) {
    return forbidden("Solo un administrador puede modificar usuarios.");
  }

  try {
    const { id } = await ctx.params;
    const body = await readJson(request);
    const store = getStore();
    const target = await store.findUserById(id);
    if (!target || target.firmId !== auth.session.firmId) {
      return jsonError("Usuario no encontrado.", 404);
    }

    const patch: { name?: string; role?: RoleId; active?: boolean } = {};

    if ("name" in body) {
      const name = optionalText(body.name, 200);
      if (!name) return jsonError("El nombre del usuario no puede quedar vacío.", 400);
      patch.name = name;
    }

    if ("role" in body) {
      if (!ROLE_VALUES.includes(body.role as RoleId)) {
        return jsonError(`El rol no es válido. Valores permitidos: ${ROLE_VALUES.join(", ")}.`, 400);
      }
      if (id === auth.session.id && body.role !== "admin") {
        return jsonError("No puede quitarse el rol de administrador a sí mismo.", 400);
      }
      patch.role = body.role as RoleId;
    }

    if ("active" in body) {
      if (typeof body.active !== "boolean") {
        return jsonError("El estado activo debe ser verdadero o falso.", 400);
      }
      if (id === auth.session.id && !body.active) {
        return jsonError("No puede desactivar su propia cuenta.", 400);
      }
      patch.active = body.active;
    }

    let passwordUpdated = false;
    if ("password" in body && body.password !== undefined && body.password !== "") {
      if (typeof body.password !== "string") {
        return jsonError("La contraseña debe ser texto.", 400);
      }
      if (body.password.length < MIN_PASSWORD_LENGTH) {
        return jsonError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`, 400);
      }
      if (body.password.length > MAX_PASSWORD_LENGTH) {
        return jsonError(`La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`, 400);
      }
      await store.updateUserPassword(target.id, await hashPasswordAsync(body.password));
      passwordUpdated = true;
    }

    const updated = await store.updateUser(auth.session.firmId, target.id, patch);
    if (!updated) return jsonError("Usuario no encontrado.", 404);

    if (patch.active === false || passwordUpdated) {
      await Promise.all([
        store.deleteUserSessions(target.id),
        store.revokeAllUserExtensionTokens(target.id),
      ]);
    }

    return Response.json({
      user: {
        id: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
        roleLabel: ROLE_LABELS[updated.role],
        active: updated.active !== false,
        createdAt: updated.createdAt ?? null,
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo actualizar el usuario.");
  }
}

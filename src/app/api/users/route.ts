import { forbidden, requireSession } from "@/lib/auth/server";
import { canCreateUsers, ROLE_LABELS } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canCreateUsers(auth.session.role)) {
    return forbidden("Solo un administrador puede consultar la lista de usuarios.");
  }
  try {
    const users = await getStore().listUsers(auth.session.firmId);
    return Response.json({
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        roleLabel: ROLE_LABELS[user.role],
        active: user.active !== false,
        createdAt: user.createdAt ?? null,
      })),
    });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los usuarios.");
  }
}

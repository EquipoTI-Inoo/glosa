import { buildProfile, updateOwnProfile } from "@/lib/auth/profile";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

const NO_STORE = { "Cache-Control": "no-store" };

/** Perfil propio: datos personales y estado de la verificación en dos pasos (nunca secretos). */
export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const user = await getStore().findUserById(auth.session.id);
    if (!user || user.active === false) return jsonError("Usuario no encontrado.", 404);
    return Response.json({ profile: await buildProfile(user) }, { headers: NO_STORE });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar el perfil.");
  }
}

/** Edita nombre y cargo. El rol no se puede cambiar desde aquí. */
export async function PATCH(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const result = await updateOwnProfile(auth.session, { name: body.name, jobTitle: body.jobTitle });
    if (!result.ok) return jsonError(result.error, result.status);
    return Response.json(
      { profile: result.profile, session: result.session, message: "Datos personales guardados." },
      { headers: NO_STORE },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el perfil.");
  }
}

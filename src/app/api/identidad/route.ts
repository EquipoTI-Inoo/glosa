import { forbidden, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { assetUrl, canManageBranding, parseIdentityInput } from "@/lib/identidad/server";
import { readJson } from "@/lib/validation";

/** Identidad del estudio de la sesión. Todos los perfiles la ven; solo admin y socio la editan. */
export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const identity = await getStore().getFirmIdentity(auth.session.firmId);
    if (!identity) return jsonError("Estudio no encontrado.", 404);
    return Response.json({
      identity,
      logoUrl: assetUrl(identity.logoAssetId),
      firmName: auth.session.firm,
      canEdit: canManageBranding(auth.session.role),
    });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar la identidad del estudio.");
  }
}

export async function PUT(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede editar la identidad del estudio.");
  }
  try {
    const patch = parseIdentityInput(await readJson(request));
    const identity = await getStore().saveFirmIdentity(auth.session.firmId, patch, auth.session.id);
    return Response.json({ identity, logoUrl: assetUrl(identity.logoAssetId), canEdit: true });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar la identidad del estudio.");
  }
}

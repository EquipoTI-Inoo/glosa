import { forbidden, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { MAX_LOGO_BYTES } from "@/lib/identidad/files";
import { assetUrl, canManageBranding, discardAsset, readUploadedFile, storeAsset } from "@/lib/identidad/server";

const LOGO_FORMATS = ["png", "jpeg", "svg"] as const;

/** Sube (o reemplaza) el logo del estudio: PNG, JPG o SVG seguro, hasta 2 MB. */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede cambiar el logo del estudio.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_LOGO_BYTES + 256 * 1024) {
    return jsonError("El logo supera el tamaño máximo de 2 MB.", 413);
  }
  try {
    const { check, name } = await readUploadedFile(await request.formData(), LOGO_FORMATS, MAX_LOGO_BYTES);
    if (!check.ok) return jsonError(check.error, check.status);
    const asset = await storeAsset({ session: auth.session, purpose: "logo_estudio", name, check });
    const { previous } = await getStore().setFirmLogo(auth.session.firmId, asset.id);
    if (previous && previous !== asset.id) await discardAsset(auth.session.firmId, previous);
    return Response.json({ logoAssetId: asset.id, logoUrl: assetUrl(asset.id) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el logo.");
  }
}

export async function DELETE(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede quitar el logo del estudio.");
  }
  try {
    const { previous } = await getStore().setFirmLogo(auth.session.firmId, null);
    await discardAsset(auth.session.firmId, previous);
    return Response.json({ ok: true, logoAssetId: null, logoUrl: null });
  } catch (error) {
    return errorResponse(error, "No se pudo quitar el logo.");
  }
}

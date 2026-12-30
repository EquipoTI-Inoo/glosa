import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { MAX_LOGO_BYTES } from "@/lib/identidad/files";
import { assetUrl, discardAsset, readUploadedFile, storeAsset } from "@/lib/identidad/server";

const LOGO_FORMATS = ["png", "jpeg", "svg"] as const;

/**
 * Logo del cliente. Mismo permiso que editar la ficha del cliente (cualquier
 * perfil del estudio). Un cliente de otro estudio responde 404.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/clients/[id]/logo">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_LOGO_BYTES + 256 * 1024) {
    return jsonError("El logo supera el tamaño máximo de 2 MB.", 413);
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const client = await store.getClient(auth.session.firmId, id);
    if (!client) return jsonError("Cliente no encontrado.", 404);
    const { check, name } = await readUploadedFile(await request.formData(), LOGO_FORMATS, MAX_LOGO_BYTES);
    if (!check.ok) return jsonError(check.error, check.status);
    const asset = await storeAsset({ session: auth.session, purpose: "logo_cliente", name, check });
    const result = await store.setClientLogo(auth.session.firmId, id, asset.id);
    if (!result) {
      await discardAsset(auth.session.firmId, asset.id);
      return jsonError("Cliente no encontrado.", 404);
    }
    if (result.previous && result.previous !== asset.id) await discardAsset(auth.session.firmId, result.previous);
    return Response.json({ logoAssetId: asset.id, logoUrl: assetUrl(asset.id) }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el logo del cliente.");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/clients/[id]/logo">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const result = await getStore().setClientLogo(auth.session.firmId, id, null);
    if (!result) return jsonError("Cliente no encontrado.", 404);
    await discardAsset(auth.session.firmId, result.previous);
    return Response.json({ ok: true, logoAssetId: null });
  } catch (error) {
    return errorResponse(error, "No se pudo quitar el logo del cliente.");
  }
}

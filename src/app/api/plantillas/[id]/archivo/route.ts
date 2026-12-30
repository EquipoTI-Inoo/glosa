import { forbidden, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { MAX_TEMPLATE_BYTES } from "@/lib/identidad/files";
import { canManageBranding, discardAsset, readUploadedFile, storeAsset } from "@/lib/identidad/server";
import { TEMPLATE_FORMATS } from "@/lib/identidad/templates";

/** Reemplaza el archivo de una plantilla conservando nombre, tipo, cliente y predeterminada. */
export async function POST(request: Request, ctx: RouteContext<"/api/plantillas/[id]/archivo">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede reemplazar plantillas.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_TEMPLATE_BYTES + 512 * 1024) {
    return jsonError("La plantilla supera el tamaño máximo de 10 MB.", 413);
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await store.getTemplate(auth.session.firmId, id);
    if (!current) return jsonError("Plantilla no encontrada.", 404);
    const { check, name } = await readUploadedFile(await request.formData(), TEMPLATE_FORMATS, MAX_TEMPLATE_BYTES);
    if (!check.ok) return jsonError(check.error, check.status);
    const asset = await storeAsset({ session: auth.session, purpose: "plantilla", name, check });
    let template;
    try {
      template = await store.updateTemplate(auth.session.firmId, id, { assetId: asset.id });
    } catch (error) {
      await discardAsset(auth.session.firmId, asset.id);
      throw error;
    }
    if (!template) {
      await discardAsset(auth.session.firmId, asset.id);
      return jsonError("Plantilla no encontrada.", 404);
    }
    await discardAsset(auth.session.firmId, current.assetId);
    return Response.json({ template });
  } catch (error) {
    return errorResponse(error, "No se pudo reemplazar el archivo.");
  }
}

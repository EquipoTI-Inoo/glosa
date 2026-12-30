import mammoth from "mammoth";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { letterheadPreview } from "@/lib/docx/letterhead";
import { errorResponse, jsonError } from "@/lib/http";
import { sanitizeDocHtml } from "@/lib/identidad/html";
import { buildPlaceholderValues } from "@/lib/identidad/placeholders";
import { readAssetBytes } from "@/lib/identidad/server";

/**
 * Vista previa de una plantilla del estudio: cuerpo en HTML (mammoth, saneado) y,
 * en hojas membretadas, encabezado y pie aproximados (con los datos del estudio).
 * El cuerpo se usa también para cargar la plantilla en el editor.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/plantillas/[id]/vista">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const template = await store.getTemplate(auth.session.firmId, id);
    if (!template) return jsonError("Plantilla no encontrada.", 404);
    if (template.format !== "docx") {
      return Response.json({ format: template.format, bodyHtml: "", headerHtml: "", footerHtml: "" });
    }
    const asset = await store.getAsset(auth.session.firmId, template.assetId);
    if (!asset) return jsonError("Archivo de la plantilla no encontrado.", 404);
    const bytes = await readAssetBytes(asset);
    const converted = await mammoth.convertToHtml({ buffer: bytes });
    const bodyHtml = sanitizeDocHtml(converted.value);
    let headerHtml = "";
    let footerHtml = "";
    try {
      const identity = await store.getFirmIdentity(auth.session.firmId);
      const client = template.clientId ? await store.getClient(auth.session.firmId, template.clientId) : null;
      const values = buildPlaceholderValues({ identity, firmName: auth.session.firm, client, userName: auth.session.name });
      const preview = letterheadPreview(bytes, values);
      // letterheadPreview construye el HTML con texto escapado, estilos de lista blanca e imágenes PNG/JPEG en data URI.
      headerHtml = preview.headerHtml;
      footerHtml = preview.footerHtml;
    } catch {
      /* encabezado o pie ilegibles: se muestra solo el cuerpo */
    }
    return Response.json(
      { format: "docx", bodyHtml, headerHtml, footerHtml },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "No se pudo generar la vista previa.");
  }
}

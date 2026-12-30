import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { FORMAT_MIME, safeDownloadName } from "@/lib/identidad/files";
import { readAssetBytes } from "@/lib/identidad/server";

/**
 * Sirve un logo o plantilla del estudio de la sesión, por id (nunca por ruta de disco).
 * Un id de otro estudio responde 404. El Content-Type sale del formato detectado al
 * subir, no del navegador. Los SVG llevan una CSP que impide ejecutar nada.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/identidad/archivos/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const asset = await getStore().getAsset(auth.session.firmId, id);
    if (!asset) return jsonError("Archivo no encontrado.", 404);
    let bytes: Buffer;
    try {
      bytes = await readAssetBytes(asset);
    } catch {
      return jsonError("No se pudo leer el archivo almacenado.", 404);
    }
    const isImage = asset.format === "png" || asset.format === "jpeg" || asset.format === "svg";
    const download = new URL(request.url).searchParams.get("descargar") === "1" || !isImage;
    const filename = safeDownloadName(asset.originalName);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": FORMAT_MIME[asset.format],
        "Content-Length": String(bytes.length),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
        // El id cambia al reemplazar el archivo: se puede cachear en el navegador del usuario.
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo descargar el archivo.");
  }
}

import { forbidden, requireSession } from "@/lib/auth/server";
import { canOperateAgents } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readStoredFile, removeStoredFile } from "@/lib/storage";

export async function GET(_request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const document = await getStore().getDocument(auth.session.firmId, id);
    if (!document) return jsonError("Archivo no encontrado.", 404);
    let buffer: Buffer;
    try {
      buffer = await readStoredFile(document.storedName);
    } catch {
      return jsonError("No se pudo leer el archivo almacenado.", 404);
    }
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": document.mime || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${document.originalName.replace(/[^\w.\-]+/g, "_")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo descargar el archivo.");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canOperateAgents(auth.session.role)) {
    return forbidden("Su perfil no puede eliminar archivos del caso.");
  }
  try {
    const { id } = await ctx.params;
    const removed = await getStore().deleteDocument(auth.session.firmId, id);
    if (!removed) return jsonError("Archivo no encontrado.", 404);
    await removeStoredFile(removed.storedName);
    return Response.json({ ok: true, id: removed.id });
  } catch (error) {
    return errorResponse(error, "No se pudo eliminar el archivo.");
  }
}

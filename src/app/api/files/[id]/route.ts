import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { readStoredFile } from "@/lib/storage";

export async function GET(_request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const document = await getStore().getDocument(id);
  if (!document) return Response.json({ error: "Archivo no encontrado." }, { status: 404 });
  try {
    const buffer = await readStoredFile(document.storedName);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": document.mime || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${document.originalName.replace(/[^\w.\-]+/g, "_")}"`,
      },
    });
  } catch {
    return Response.json({ error: "No se pudo leer el archivo almacenado." }, { status: 404 });
  }
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireSession } from "@/lib/auth/server";
import { EXTENSION_ZIP_NAME, buildExtensionZip } from "@/lib/extension/zip";
import { errorResponse } from "@/lib/http";


/**
 * Descarga de la extensión de Chrome, solo para usuarios con sesión.
 * Sirve el .zip generado en el build (storage/downloads) o, si no existe, lo genera al momento.
 */
export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    let zip: Buffer;
    try {
      zip = await readFile(path.join(process.cwd(), "storage", "downloads", EXTENSION_ZIP_NAME));
    } catch {
      zip = (await buildExtensionZip()).zip;
    }
    return new Response(new Uint8Array(zip), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${EXTENSION_ZIP_NAME}"`,
        "Content-Length": String(zip.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo preparar la descarga de la extensión.");
  }
}

import { requireSession } from "@/lib/auth/server";
import { extractDocumentText } from "@/lib/documents/extract";
import { jsonError } from "@/lib/http";
import { MAX_UPLOAD_BYTES } from "@/lib/storage";

const TOO_LARGE = "El archivo supera el tamaño máximo de 15 MB.";

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 1024 * 1024) return jsonError(TOO_LARGE, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("No se pudo leer el formulario enviado.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError("Adjunte un archivo.", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(TOO_LARGE, 413);

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await extractDocumentText({
      name: file.name,
      type: file.type,
      buffer,
    });
    const emptyWarning =
      text.length === 0
        ? "El documento no contiene texto seleccionable (puede ser un escaneo o imagen sin OCR)."
        : undefined;
    return Response.json({
      name: file.name,
      mime: file.type,
      size: file.size,
      text,
      ...(emptyWarning ? { emptyWarning } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Formato no soportado")) {
      return jsonError(error.message, 400);
    }
    console.error("[LexIA] Error al extraer texto de documento:", error);
    return jsonError("No se pudo leer el contenido del archivo. Verifique que no esté dañado ni protegido con contraseña.", 400);
  }
}

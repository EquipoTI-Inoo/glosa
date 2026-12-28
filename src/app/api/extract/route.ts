import { requireSession } from "@/lib/auth/server";
import { extractDocumentText } from "@/lib/documents/extract";
import { jsonError } from "@/lib/http";
import { MAX_UPLOAD_BYTES } from "@/lib/storage";

const TOO_LARGE = "El archivo supera el tamaño máximo de 15 MB.";

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  // Rechaza antes de leer el cuerpo si el tamaño declarado ya excede el límite.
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
    return Response.json({
      name: file.name,
      mime: file.type,
      size: file.size,
      text,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo leer el archivo.";
    return jsonError(message, 400);
  }
}

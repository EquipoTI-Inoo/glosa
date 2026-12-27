import { requireSession } from "@/lib/auth/server";
import { extractDocumentText } from "@/lib/documents/extract";

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Adjunte un archivo." }, { status: 400 });
  }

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
    return Response.json({ error: message }, { status: 400 });
  }
}

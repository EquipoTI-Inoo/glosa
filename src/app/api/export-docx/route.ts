import { requireSession } from "@/lib/auth/server";
import { jsonToDocx, textToDocx, type DocNode } from "@/lib/docx/export";
import { mergeIntoLetterhead } from "@/lib/docx/letterhead";
import { errorResponse, jsonError } from "@/lib/http";
import { parseLetterheadChoice, resolveLetterhead } from "@/lib/identidad/letterhead-server";
import { readJson } from "@/lib/validation";

/**
 * Exporta el documento del editor a Word. Con `letterhead` aplica la hoja
 * membretada elegida (siempre del estudio de la sesión):
 *  - .docx subido: se usa como base y se inserta el contenido en su cuerpo;
 *  - datos del estudio/cliente o PDF de referencia: encabezado y pie generados.
 */
export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;

  try {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text : "";
    const json =
      body.json && typeof body.json === "object" && !Array.isArray(body.json) ? (body.json as DocNode) : null;
    if (!text.trim() && !json) {
      return jsonError("No hay texto para exportar.", 400);
    }
    const title = (typeof body.title === "string" && body.title.trim().slice(0, 200)) || "Documento LexIA";
    const letterhead = await resolveLetterhead(auth.session, parseLetterheadChoice(body.letterhead));

    let bytes: Uint8Array;
    if (letterhead.kind === "docx") {
      const content = json ? await jsonToDocx(title, json, text, { includeTitle: false }) : await textToDocx(title, text, { includeTitle: false });
      bytes = mergeIntoLetterhead(letterhead.base, content, letterhead.values);
    } else if (letterhead.kind === "generated") {
      const options = { includeTitle: false, letterhead: letterhead.letterhead };
      bytes = json ? await jsonToDocx(title, json, text, options) : await textToDocx(title, text, options);
    } else {
      bytes = json ? await jsonToDocx(title, json, text) : await textToDocx(title, text);
    }
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${title.replace(/[^\w.-]+/g, "_")}.docx"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo exportar el documento Word.");
  }
}

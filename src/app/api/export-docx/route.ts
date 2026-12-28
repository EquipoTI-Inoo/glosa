import { requireSession } from "@/lib/auth/server";
import { jsonToDocx, textToDocx } from "@/lib/docx/export";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;

  try {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text : "";
    const json =
      body.json && typeof body.json === "object" && !Array.isArray(body.json)
        ? (body.json as Parameters<typeof jsonToDocx>[1])
        : null;
    if (!text.trim() && !json) {
      return jsonError("No hay texto para exportar.", 400);
    }
    const title = (typeof body.title === "string" && body.title.trim().slice(0, 200)) || "Documento LexIA";
    const buffer = json ? await jsonToDocx(title, json, text) : await textToDocx(title, text);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${title.replace(/[^\w.-]+/g, "_")}.docx"`,
      },
    });
  } catch (error) {
    return errorResponse(error, "No se pudo exportar el documento Word.");
  }
}

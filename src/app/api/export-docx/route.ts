import { requireSession } from "@/lib/auth/server";
import { jsonToDocx, textToDocx } from "@/lib/docx/export";

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    title?: string;
    text?: string;
    json?: { type: string; content?: unknown[] };
  };
  if (!body.text?.trim() && !body.json) {
    return Response.json({ error: "No hay texto para exportar." }, { status: 400 });
  }
  const title = body.title || "Documento LexIA";
  const buffer = body.json
    ? await jsonToDocx(title, body.json as Parameters<typeof jsonToDocx>[1], body.text ?? "")
    : await textToDocx(title, body.text ?? "");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${title.replace(/[^\w.-]+/g, "_")}.docx"`,
    },
  });
}

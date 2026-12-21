import { textToDocx } from "@/lib/docx/export";

export async function POST(request: Request) {
  const body = (await request.json()) as { title?: string; text?: string };
  if (!body.text?.trim()) {
    return Response.json({ error: "No hay texto para exportar." }, { status: 400 });
  }
  const buffer = await textToDocx(body.title || "Documento Glosa", body.text);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${(body.title || "glosa").replace(/[^\w.-]+/g, "_")}.docx"`,
    },
  });
}

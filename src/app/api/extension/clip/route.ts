import { randomBytes } from "node:crypto";
import { emitAgentEvent } from "@/lib/agents";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore } from "@/lib/db";
import { saveUpload } from "@/lib/storage";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const body = (await request.json()) as {
    caseId?: string;
    url?: string;
    title?: string;
    excerpt?: string;
    text?: string;
  };
  if (!body.caseId || !body.url?.trim()) {
    return withCors(request, Response.json({ error: "Indique el caso y la URL de la página." }, { status: 400 }));
  }
  const matter = await getStore().getCase(body.caseId);
  if (!matter) return withCors(request, Response.json({ error: "Caso no encontrado." }, { status: 404 }));
  const excerpt = (body.excerpt || body.text || "").slice(0, 8000);
  const note = await getStore().createNote({
    id: `note-${randomBytes(6).toString("hex")}`,
    caseId: matter.id,
    authorId: auth.session.id ?? null,
    body: [`Clip web: ${body.title?.trim() || body.url}`, body.url, excerpt].filter(Boolean).join("\n"),
    createdAt: new Date().toISOString(),
  });
  const file = new File([excerpt || body.url], `${(body.title || "clip").replace(/[^\w.-]+/g, "_").slice(0, 40)}.txt`, {
    type: "text/plain",
  });
  const stored = await saveUpload(file);
  const document = await getStore().createDocument({
    id: `doc-${stored.storedName}`,
    caseId: matter.id,
    originalName: file.name,
    storedName: stored.storedName,
    mime: "text/plain",
    size: stored.size,
    uploadedBy: auth.session.id,
    createdAt: new Date().toISOString(),
  });
  await emitAgentEvent({
    type: "document.uploaded",
    payload: { documentId: document.id, caseId: matter.id, originalName: document.originalName, source: "extension.clip" },
  });
  return withCors(request, Response.json({ note, document }, { status: 201 }));
}

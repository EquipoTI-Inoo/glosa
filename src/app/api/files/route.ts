import { emitAgentEvent } from "@/lib/agents";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { saveUpload, validateUpload } from "@/lib/storage";
import type { CaseDocument } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const caseId = new URL(request.url).searchParams.get("caseId") ?? undefined;
  const documents = await getStore().listDocuments(caseId);
  return Response.json({ documents });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const form = await request.formData();
  const file = form.get("file");
  const caseId = String(form.get("caseId") ?? "");
  if (!(file instanceof File)) {
    return Response.json({ error: "Adjunte un archivo." }, { status: 400 });
  }
  if (!caseId) {
    return Response.json({ error: "Indique el caso al que pertenece el archivo." }, { status: 400 });
  }
  const matter = await getStore().getCase(caseId);
  if (!matter) return Response.json({ error: "Caso no encontrado." }, { status: 404 });
  const invalid = validateUpload(file);
  if (invalid) return Response.json({ error: invalid }, { status: 400 });

  const stored = await saveUpload(file);
  const document: CaseDocument = {
    id: `doc-${stored.storedName}`,
    caseId,
    originalName: file.name,
    storedName: stored.storedName,
    mime: file.type || "application/octet-stream",
    size: stored.size,
    uploadedBy: auth.session.id,
    createdAt: new Date().toISOString(),
  };
  const saved = await getStore().createDocument(document);
  await emitAgentEvent({
    type: "document.uploaded",
    payload: { documentId: saved.id, caseId: saved.caseId, originalName: saved.originalName },
  });
  return Response.json({ document: saved }, { status: 201 });
}

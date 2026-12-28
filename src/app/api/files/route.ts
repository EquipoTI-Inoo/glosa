import { emitAgentEvent } from "@/lib/agents";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError, runInBackground } from "@/lib/http";
import { MAX_UPLOAD_BYTES, removeStoredFile, saveUpload, validateUpload } from "@/lib/storage";
import type { CaseDocument } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const caseId = new URL(request.url).searchParams.get("caseId") || undefined;
    const documents = await getStore().listDocuments(auth.session.firmId, caseId);
    return Response.json({ documents });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los archivos.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 1024 * 1024) {
    return jsonError("El archivo supera el tamaño máximo de 15 MB.", 413);
  }
  try {
    const firmId = auth.session.firmId;
    const form = await request.formData();
    const file = form.get("file");
    const caseId = String(form.get("caseId") ?? "");
    if (!(file instanceof File)) return jsonError("Adjunte un archivo.", 400);
    if (!caseId) return jsonError("Indique el caso al que pertenece el archivo.", 400);
    if (file.size > MAX_UPLOAD_BYTES) return jsonError("El archivo supera el tamaño máximo de 15 MB.", 413);
    const store = getStore();
    const matter = await store.getCase(firmId, caseId);
    if (!matter) return jsonError("Caso no encontrado.", 404);
    const invalid = validateUpload(file);
    if (invalid) return jsonError(invalid, 400);

    const stored = await saveUpload(file);
    const document: CaseDocument = {
      id: `doc-${stored.storedName}`,
      caseId: matter.id,
      originalName: file.name.slice(0, 255),
      storedName: stored.storedName,
      mime: file.type || "application/octet-stream",
      size: stored.size,
      uploadedBy: auth.session.id,
      createdAt: new Date().toISOString(),
    };
    let saved: CaseDocument;
    try {
      saved = await store.createDocument(firmId, document);
    } catch (error) {
      await removeStoredFile(stored.storedName);
      throw error;
    }
    runInBackground("document.uploaded", () =>
      emitAgentEvent(firmId, {
        type: "document.uploaded",
        payload: { documentId: saved.id, caseId: saved.caseId, originalName: saved.originalName },
      }),
    );
    return Response.json({ document: saved }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el archivo.");
  }
}

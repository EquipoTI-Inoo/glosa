import { randomBytes } from "node:crypto";
import { emitAgentEvent } from "@/lib/agents";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError, runInBackground } from "@/lib/http";
import { removeStoredFile, saveUpload } from "@/lib/storage";
import { optionalText, readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

function parsePageUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const firmId = auth.session.firmId;
    const body = await readJson(request);
    const caseId = typeof body.caseId === "string" ? body.caseId : "";
    const url = parsePageUrl(body.url);
    if (!caseId || !url) {
      return withCors(request, jsonError("Indique el caso y una URL http(s) válida de la página.", 400));
    }
    const store = getStore();
    const matter = await store.getCase(firmId, caseId);
    if (!matter) return withCors(request, jsonError("Caso no encontrado.", 404));
    const title = optionalText(body.title, 300) || url;
    const excerpt = (optionalText(body.excerpt, 8000) || optionalText(body.text, 8000) || "").slice(0, 8000);
    const note = await store.createNote(firmId, {
      id: `note-${randomBytes(6).toString("hex")}`,
      caseId: matter.id,
      authorId: auth.session.id,
      body: [`Clip web: ${title}`, url, excerpt].filter(Boolean).join("\n"),
      createdAt: new Date().toISOString(),
    });
    const file = new File([excerpt || url], `${title.replace(/[^\w.-]+/g, "_").slice(0, 40) || "clip"}.txt`, {
      type: "text/plain",
    });
    const stored = await saveUpload(file);
    let document;
    try {
      document = await store.createDocument(firmId, {
        id: `doc-${stored.storedName}`,
        caseId: matter.id,
        originalName: file.name,
        storedName: stored.storedName,
        mime: "text/plain",
        size: stored.size,
        uploadedBy: auth.session.id,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      await removeStoredFile(stored.storedName);
      throw error;
    }
    const saved = document;
    runInBackground("document.uploaded", () =>
      emitAgentEvent(firmId, {
        type: "document.uploaded",
        payload: { documentId: saved.id, caseId: matter.id, originalName: saved.originalName, source: "extension.clip" },
      }),
    );
    return withCors(request, Response.json({ note, document: saved }, { status: 201 }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo guardar el recorte."));
  }
}

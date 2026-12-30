import { randomBytes } from "node:crypto";
import { forbidden, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { MAX_TEMPLATE_BYTES } from "@/lib/identidad/files";
import { canManageBranding, discardAsset, readUploadedFile, storeAsset } from "@/lib/identidad/server";
import {
  TEMPLATE_FORMATS,
  parseBool,
  parseTemplateClient,
  parseTemplateKind,
  parseTemplateName,
} from "@/lib/identidad/templates";
import type { DocTemplateRecord } from "@/lib/identidad/types";

/** Plantillas y hojas membretadas del estudio. Filtros opcionales: ?q=, ?tipo=, ?cliente=. */
export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") ?? "").trim().toLowerCase();
    const kind = params.get("tipo") ?? "";
    const client = params.get("cliente") ?? "";
    let templates = await getStore().listTemplates(auth.session.firmId);
    if (q) templates = templates.filter((item) => `${item.name} ${item.fileName}`.toLowerCase().includes(q));
    if (kind) templates = templates.filter((item) => item.kind === kind);
    if (client === "estudio") templates = templates.filter((item) => !item.clientId);
    else if (client) templates = templates.filter((item) => item.clientId === client);
    return Response.json({ templates, canEdit: canManageBranding(auth.session.role) });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las plantillas.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede subir plantillas.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_TEMPLATE_BYTES + 512 * 1024) {
    return jsonError("La plantilla supera el tamaño máximo de 10 MB.", 413);
  }
  try {
    const form = await request.formData();
    const name = parseTemplateName(form.get("name"), true)!;
    const kind = parseTemplateKind(form.get("kind"), true)!;
    const clientId = parseTemplateClient(form.get("clientId") ?? "") ?? null;
    const store = getStore();
    if (clientId && !(await store.getClient(auth.session.firmId, clientId))) {
      return jsonError("Cliente no encontrado.", 404);
    }
    const { check, name: fileName } = await readUploadedFile(form, TEMPLATE_FORMATS, MAX_TEMPLATE_BYTES);
    if (!check.ok) return jsonError(check.error, check.status);
    const asset = await storeAsset({ session: auth.session, purpose: "plantilla", name: fileName, check });
    const now = new Date().toISOString();
    const record: DocTemplateRecord = {
      id: `tpl-${randomBytes(9).toString("hex")}`,
      firmId: auth.session.firmId,
      name,
      kind,
      clientId,
      assetId: asset.id,
      isDefault: parseBool(form.get("isDefault")),
      createdBy: auth.session.id,
      createdAt: now,
      updatedAt: now,
    };
    try {
      const template = await store.createTemplate(record);
      return Response.json({ template }, { status: 201 });
    } catch (error) {
      await discardAsset(auth.session.firmId, asset.id);
      throw error;
    }
  } catch (error) {
    return errorResponse(error, "No se pudo guardar la plantilla.");
  }
}

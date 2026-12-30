import { forbidden, requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { canManageBranding, discardAsset } from "@/lib/identidad/server";
import { parseTemplateClient, parseTemplateKind, parseTemplateName } from "@/lib/identidad/templates";
import { readJson } from "@/lib/validation";

export async function GET(_request: Request, ctx: RouteContext<"/api/plantillas/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const template = await getStore().getTemplate(auth.session.firmId, id);
    if (!template) return jsonError("Plantilla no encontrada.", 404);
    return Response.json({ template });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar la plantilla.");
  }
}

/** Renombrar, cambiar tipo o cliente, o marcar como predeterminada. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/plantillas/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede editar plantillas.");
  }
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await store.getTemplate(auth.session.firmId, id);
    if (!current) return jsonError("Plantilla no encontrada.", 404);
    const body = await readJson(request);
    const clientId = parseTemplateClient(body.clientId);
    if (clientId && !(await store.getClient(auth.session.firmId, clientId))) {
      return jsonError("Cliente no encontrado.", 404);
    }
    let template = await store.updateTemplate(auth.session.firmId, id, {
      name: parseTemplateName(body.name, false),
      kind: parseTemplateKind(body.kind, false),
      clientId,
    });
    if (template && typeof body.isDefault === "boolean") {
      template = await store.setDefaultTemplate(auth.session.firmId, id, body.isDefault);
    }
    if (!template) return jsonError("Plantilla no encontrada.", 404);
    return Response.json({ template });
  } catch (error) {
    return errorResponse(error, "No se pudo actualizar la plantilla.");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/plantillas/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageBranding(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede eliminar plantillas.");
  }
  try {
    const { id } = await ctx.params;
    const removed = await getStore().deleteTemplate(auth.session.firmId, id);
    if (!removed) return jsonError("Plantilla no encontrada.", 404);
    await discardAsset(auth.session.firmId, removed.assetId);
    return Response.json({ ok: true, id: removed.id });
  } catch (error) {
    return errorResponse(error, "No se pudo eliminar la plantilla.");
  }
}

import { requireSession } from "@/lib/auth/server";
import { parseClientInput } from "@/lib/cases/input";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import type { Client } from "@/lib/types";
import { readJson } from "@/lib/validation";

export async function GET(_request: Request, ctx: RouteContext<"/api/clients/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const client = await store.getClient(auth.session.firmId, id);
    if (!client) return jsonError("Cliente no encontrado.", 404);
    const cases = (await store.listCases(auth.session.firmId)).filter((matter) => matter.clientId === id);
    return Response.json({ client, cases });
  } catch (error) {
    return errorResponse(error, "No se pudo cargar el cliente.");
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/clients/[id]">) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const store = getStore();
    const current = await store.getClient(auth.session.firmId, id);
    if (!current) return jsonError("Cliente no encontrado.", 404);
    const input = parseClientInput(await readJson(request));
    if ("name" in input && !input.name) {
      return jsonError("Indique la razón social o el nombre del cliente.", 400);
    }
    const client: Client = {
      ...current,
      ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
      id: current.id,
      name: input.name || current.name,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const saved = await store.upsertClient(auth.session.firmId, client);
    return Response.json({ client: saved });
  } catch (error) {
    return errorResponse(error, "No se pudo guardar el cliente.");
  }
}

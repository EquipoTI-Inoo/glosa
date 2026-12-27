import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import type { Client, ClientKind } from "@/lib/types";

export async function GET(_request: Request, ctx: RouteContext<"/api/clients/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const client = await getStore().getClient(id);
  if (!client) return Response.json({ error: "Cliente no encontrado." }, { status: 404 });
  const cases = (await getStore().listCases()).filter((matter) => matter.clientId === id);
  return Response.json({ client, cases });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/clients/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const current = await getStore().getClient(id);
  if (!current) return Response.json({ error: "Cliente no encontrado." }, { status: 404 });
  const body = (await request.json()) as Partial<Client>;
  const kind: ClientKind =
    body.kind === "Persona Natural" || body.kind === "Persona Jurídica" ? body.kind : current.kind;
  const client: Client = {
    ...current,
    ...body,
    id,
    kind,
    name: body.name?.trim() || current.name,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  const saved = await getStore().upsertClient(client);
  return Response.json({ client: saved });
}

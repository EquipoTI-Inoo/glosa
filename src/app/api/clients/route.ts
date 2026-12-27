import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import type { Client, ClientKind } from "@/lib/types";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const clients = await getStore().listClients();
  return Response.json({ clients });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const body = (await request.json()) as Partial<Client>;
  if (!body.name?.trim()) {
    return Response.json({ error: "Indique la razón social o el nombre del cliente." }, { status: 400 });
  }
  const kind: ClientKind = body.kind === "Persona Natural" ? "Persona Natural" : "Persona Jurídica";
  const client: Client = {
    id: body.id?.trim() || `cli-${Date.now()}`,
    name: body.name.trim(),
    taxId: body.taxId?.trim() ?? "",
    kind,
    contact: body.contact?.trim() ?? "",
    email: body.email?.trim() ?? "",
    phone: body.phone?.trim() ?? "",
    notes: body.notes?.trim() ?? "",
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  const saved = await getStore().upsertClient(client);
  return Response.json({ client: saved }, { status: 201 });
}

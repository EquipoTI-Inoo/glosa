import { randomBytes } from "node:crypto";
import { requireSession } from "@/lib/auth/server";
import { parseClientInput } from "@/lib/cases/input";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import type { Client } from "@/lib/types";
import { readJson } from "@/lib/validation";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const clients = await getStore().listClients(auth.session.firmId);
    return Response.json({ clients });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los clientes.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const input = parseClientInput(await readJson(request));
    if (!input.name) {
      return jsonError("Indique la razón social o el nombre del cliente.", 400);
    }
    const client: Client = {
      id: `cli-${randomBytes(6).toString("hex")}`,
      name: input.name,
      taxId: input.taxId ?? "",
      kind: input.kind ?? "Persona Jurídica",
      contact: input.contact ?? "",
      email: input.email ?? "",
      phone: input.phone ?? "",
      notes: input.notes ?? "",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const saved = await getStore().upsertClient(auth.session.firmId, client);
    return Response.json({ client: saved }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo crear el cliente.");
  }
}

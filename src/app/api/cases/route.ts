import { randomBytes } from "node:crypto";
import { emitAgentEvent } from "@/lib/agents";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { requireSession } from "@/lib/auth/server";
import { normalizeMatter } from "@/lib/cases/display";
import { parseCaseInput } from "@/lib/cases/input";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError, runInBackground } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const cases = await getStore().listCases(auth.session.firmId);
    return withCors(request, Response.json({ cases }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudieron cargar los casos."));
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const firmId = auth.session.firmId;
    const input = parseCaseInput(await readJson(request));
    const store = getStore();
    if (input.clientId && !(await store.getClient(firmId, input.clientId))) {
      return jsonError("El cliente indicado no existe en este estudio.", 400);
    }
    const title = input.title || "Nuevo caso";
    const matter = normalizeMatter({
      ...input,
      id: `mat-${randomBytes(6).toString("hex")}`,
      title,
      tag: input.tag || title,
    });
    const saved = await store.upsertCase(firmId, matter);
    runInBackground("case.created", () =>
      emitAgentEvent(firmId, {
        type: "case.created",
        payload: { caseId: saved.id, clientId: saved.clientId, tag: saved.tag },
      }),
    );
    return Response.json({ case: saved }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo crear el caso.");
  }
}

import { newAgentFrom, sourceRecords } from "@/lib/agents/access";
import { visibleAgents } from "@/lib/agents/overview";
import { parseAgentInput, studioProblem } from "@/lib/agents/input";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    return Response.json(await visibleAgents(auth.session));
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los agentes.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede crear agentes.");
  }
  try {
    const body = await readJson(request);
    const input = parseAgentInput(body);
    if (!input.name) return jsonError("Indique el nombre del agente.", 400);
    const now = new Date().toISOString();
    const agent = newAgentFrom({ ...input, name: input.name }, auth.session, now);
    // Desde el constructor (studio: true) se exige un agente completo, como en Nortia.
    if (body.studio === true) {
      const problem = studioProblem(agent);
      if (problem) return jsonError(problem, 400);
    }
    const store = getStore();
    const saved = await store.upsertAgent(agent);
    const sources = input.sources
      ? await store.replaceAgentSources(saved.firmId, saved.id, sourceRecords(saved.firmId, saved.id, input.sources, [], now))
      : [];
    return Response.json({ agent: saved, sources }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo crear el agente.");
  }
}

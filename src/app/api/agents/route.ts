import { canSeeAgent, newAgentFrom, sourceRecords } from "@/lib/agents/access";
import { modelFor } from "@/lib/agents/engine";
import { parseAgentInput, studioProblem } from "@/lib/agents/input";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { resolveLlmProvider } from "@/lib/llm/config";
import { readJson } from "@/lib/validation";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const agents = (await getStore().listAgents(auth.session.firmId)).filter((agent) => canSeeAgent(agent, auth.session));
    // Para la interfaz: si el ensayo con IA está disponible y con qué modelos trabaja cada capacidad.
    const available = resolveLlmProvider() !== "mock";
    return Response.json({
      agents,
      ai: {
        available,
        models: available
          ? { haiku: modelFor("haiku").model, sonnet: modelFor("sonnet").model, opus: modelFor("opus").model }
          : null,
      },
    });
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

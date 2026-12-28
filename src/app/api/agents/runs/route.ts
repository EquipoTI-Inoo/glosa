import { agentDirectory } from "@/lib/agents/access";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const store = getStore();
    const all = await store.listAgentRuns(auth.session.firmId);
    const { directory, hidden } = await agentDirectory(store, auth.session, all.map((run) => run.agentId));
    // `agents` incluye archivados para que el historial conserve sus nombres.
    return Response.json({ runs: all.filter((run) => !hidden.has(run.agentId)), agents: directory });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las ejecuciones.");
  }
}

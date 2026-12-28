import { agentDirectory } from "@/lib/agents/access";
import { requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const store = getStore();
    const all = await store.listAgentRuns(auth.session.firmId);
    const { directory, hidden } = await agentDirectory(store, auth.session, all.map((run) => run.agentId));
    const privileged = canManageUsers(auth.session.role);
    // `agents` incluye archivados para que el historial conserve sus nombres.
    const runs = all
      .filter((run) => !hidden.has(run.agentId))
      .map((run) => {
        if (!privileged && run.triggerPayload?.readsMeetings === true) {
          return { ...run, summary: run.summary.split("\n\n")[0] };
        }
        return run;
      });
    return Response.json({ runs, agents: directory });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las ejecuciones.");
  }
}

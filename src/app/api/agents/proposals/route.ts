import { agentDirectory, canSeeProposal } from "@/lib/agents/access";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const status = new URL(request.url).searchParams.get("status") || undefined;
    const store = getStore();
    const all = await store.listAgentProposals(auth.session.firmId, status);
    const { hidden } = await agentDirectory(store, auth.session, all.map((item) => item.agentId));
    const proposals = all.filter((item) => !hidden.has(item.agentId) && canSeeProposal(item, null, auth.session));
    return Response.json({ proposals });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las propuestas.");
  }
}

import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const status = new URL(request.url).searchParams.get("status") || undefined;
    const proposals = await getStore().listAgentProposals(auth.session.firmId, status);
    return Response.json({ proposals });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las propuestas.");
  }
}

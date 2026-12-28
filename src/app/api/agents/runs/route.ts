import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const runs = await getStore().listAgentRuns(auth.session.firmId);
    return Response.json({ runs });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar las ejecuciones.");
  }
}

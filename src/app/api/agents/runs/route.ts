import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const runs = await getStore().listAgentRuns();
  return Response.json({ runs });
}

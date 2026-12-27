import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  const proposals = await getStore().listAgentProposals(status);
  return Response.json({ proposals });
}

import { runAgent } from "@/lib/agents";
import { requireSession } from "@/lib/auth/server";

export async function POST(_request: Request, ctx: RouteContext<"/api/agents/[id]/run">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  try {
    const result = await runAgent(id, { triggerType: "manual", triggerPayload: { by: auth.session.email } });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo ejecutar el agente.";
    return Response.json({ error: message }, { status: 400 });
  }
}

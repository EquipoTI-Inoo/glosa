import { decideProposal } from "@/lib/agents";
import { requireSession } from "@/lib/auth/server";

export async function POST(request: Request, ctx: RouteContext<"/api/agents/proposals/[id]/decide">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const body = (await request.json()) as {
    decision?: "approve" | "reject";
    title?: string;
    description?: string;
    payload?: Record<string, unknown>;
  };
  if (body.decision !== "approve" && body.decision !== "reject") {
    return Response.json({ error: "Indique si aprueba o rechaza la propuesta." }, { status: 400 });
  }
  try {
    const proposal = await decideProposal({
      id,
      decision: body.decision,
      reviewerId: auth.session.id,
      edits: {
        title: body.title,
        description: body.description,
        payload: body.payload,
      },
    });
    return Response.json({ proposal });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo revisar la propuesta.";
    return Response.json({ error: message }, { status: 400 });
  }
}

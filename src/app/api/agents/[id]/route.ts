import { requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import type { AgentRecord } from "@/lib/agents/types";

export async function PATCH(request: Request, ctx: RouteContext<"/api/agents/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return Response.json({ error: "Solo un administrador o socio puede configurar agentes." }, { status: 403 });
  }
  const { id } = await ctx.params;
  const current = await getStore().getAgent(id);
  if (!current) return Response.json({ error: "Agente no encontrado." }, { status: 404 });
  const body = (await request.json()) as Partial<AgentRecord>;
  const saved = await getStore().upsertAgent({
    ...current,
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  });
  return Response.json({ agent: saved });
}

import { requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { DEMO_FIRM_ID } from "@/lib/db/memory";
import type { AgentAutonomy, AgentModelTier, AgentRecord } from "@/lib/agents/types";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const agents = await getStore().listAgents();
  return Response.json({ agents });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return Response.json({ error: "Solo un administrador o socio puede crear agentes." }, { status: 403 });
  }
  const body = (await request.json()) as Partial<AgentRecord>;
  if (!body.name?.trim()) {
    return Response.json({ error: "Indique el nombre del agente." }, { status: 400 });
  }
  const now = new Date().toISOString();
  const agent: AgentRecord = {
    id: body.id?.trim() || `agt-${Date.now()}`,
    firmId: DEMO_FIRM_ID,
    slug: body.slug?.trim() || body.name.trim().toLowerCase().replace(/\s+/g, "-"),
    name: body.name.trim(),
    role: body.role?.trim() || "Agente interno",
    mission: body.mission?.trim() || "",
    instructions: body.instructions?.trim() || "",
    allowedTools: body.allowedTools ?? ["case_note"],
    triggers: body.triggers ?? ["daily_round"],
    autonomy: (body.autonomy as AgentAutonomy) || "propose",
    runDaily: Boolean(body.runDaily),
    dailyLimit: Number(body.dailyLimit ?? 6),
    modelTier: (body.modelTier as AgentModelTier) || "sonnet",
    enabled: body.enabled ?? true,
    createdAt: now,
    updatedAt: now,
  };
  const saved = await getStore().upsertAgent(agent);
  return Response.json({ agent: saved }, { status: 201 });
}

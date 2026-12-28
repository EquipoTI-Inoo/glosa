import { randomBytes } from "node:crypto";
import { parseAgentInput } from "@/lib/agents/input";
import type { AgentRecord } from "@/lib/agents/types";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { readJson } from "@/lib/validation";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const agents = await getStore().listAgents(auth.session.firmId);
    return Response.json({ agents });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los agentes.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  if (!canManageUsers(auth.session.role)) {
    return forbidden("Solo un administrador o socio puede crear agentes.");
  }
  try {
    const input = parseAgentInput(await readJson(request));
    if (!input.name) return jsonError("Indique el nombre del agente.", 400);
    const now = new Date().toISOString();
    const suffix = randomBytes(4).toString("hex");
    const agent: AgentRecord = {
      id: `agt-${randomBytes(6).toString("hex")}`,
      firmId: auth.session.firmId,
      slug: `${input.name.toLowerCase().normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "agente"}-${suffix}`,
      name: input.name,
      role: input.role || "Agente interno",
      mission: input.mission ?? "",
      instructions: input.instructions ?? "",
      allowedTools: input.allowedTools ?? ["case_note"],
      triggers: input.triggers ?? ["daily_round"],
      autonomy: input.autonomy ?? "propose",
      runDaily: input.runDaily ?? false,
      dailyLimit: input.dailyLimit ?? 6,
      modelTier: input.modelTier ?? "sonnet",
      enabled: input.enabled ?? true,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await getStore().upsertAgent(agent);
    return Response.json({ agent: saved }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo crear el agente.");
  }
}

import { planAgent } from "@/lib/llm/mock-agent";
import { runAgent } from "@/lib/llm/remote";
import type { AgentRequest } from "@/lib/llm/types";

export async function POST(request: Request) {
  const body = (await request.json()) as AgentRequest & { mode?: "plan" | "execute" };
  if (!body.message?.trim()) {
    return Response.json({ error: "Escriba una instrucción." }, { status: 400 });
  }

  if (body.mode === "plan") {
    return Response.json(planAgent(body));
  }

  const result = await runAgent(body);
  return Response.json(result);
}

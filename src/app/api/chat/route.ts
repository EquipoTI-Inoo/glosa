import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore } from "@/lib/db";
import { planAgent } from "@/lib/llm/mock-agent";
import { runAgent } from "@/lib/llm/remote";
import type { AgentRequest } from "@/lib/llm/types";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;

  const body = (await request.json()) as AgentRequest & {
    mode?: "plan" | "execute";
    conversationId?: string;
  };
  if (!body.message?.trim()) {
    return withCors(request, Response.json({ error: "Escriba una instrucción." }, { status: 400 }));
  }
  if (body.screen || body.clientId) {
    body.message = `${body.message}\n\n[Contexto: pantalla ${body.screen || "inicio"}; cliente ${body.clientId || "ninguno"}; caso ${body.matterId || "ninguno"}]`;
  }

  if (body.mode === "plan") {
    return withCors(request, Response.json(planAgent(body)));
  }

  const result = await runAgent(body);
  if (body.conversationId) {
    const store = getStore();
    await store.upsertThread({
      id: body.conversationId,
      matterId: body.matterId ?? "",
      title: body.message.slice(0, 48),
      updatedAt: new Date().toISOString(),
      status: "lista",
      messages: [],
    });
    await store.appendChatMessage(body.conversationId, {
      id: `msg-${Date.now()}`,
      role: "assistant",
      content: result.content,
      createdAt: new Date().toISOString(),
      citations: result.citations,
      steps: result.steps,
    });
  }
  return withCors(request, Response.json(result));
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const body = (await request.json()) as {
    conversationId?: string;
    messageId?: string;
    content?: string;
  };
  if (!body.conversationId || !body.messageId || typeof body.content !== "string") {
    return Response.json({ error: "Indique la conversación, el mensaje y el texto editado." }, { status: 400 });
  }
  await getStore().updateChatMessage(body.conversationId, {
    id: body.messageId,
    role: "assistant",
    content: body.content,
    createdAt: new Date().toISOString(),
  });
  return Response.json({ ok: true });
}

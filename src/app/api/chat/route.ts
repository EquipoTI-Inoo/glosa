import { randomUUID } from "node:crypto";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore, scopeFor } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { planAgent } from "@/lib/llm/mock-agent";
import { runAgent } from "@/lib/llm/remote";
import type { AgentRequest } from "@/lib/llm/types";
import { readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

function threadTitle(message: string) {
  const clean = message.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 47)}…` : clean || "Nueva conversación";
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;

  try {
    const body = (await readJson(request)) as AgentRequest & {
      /**
       * auto (recomendado): una sola petición; si la tarea requiere aprobación devuelve el plan,
       * si no, ejecuta y responde. plan: solo el plan. execute: ejecuta (requiere approved si aplica).
       */
      mode?: "plan" | "execute" | "auto";
      conversationId?: unknown;
    };
    const original = typeof body.message === "string" ? body.message.trim() : "";
    if (!original) {
      return withCors(request, jsonError("Escriba una instrucción.", 400));
    }
    const store = getStore();
    const scope = scopeFor(auth.session);

    // El caso debe existir en el estudio antes de llamar al LLM (evita pagar y luego fallar).
    const matterId =
      typeof body.matterId === "string" && body.matterId && (await store.getCase(scope.firmId, body.matterId))
        ? body.matterId
        : "";
    const request_: AgentRequest = { ...body, message: original, query: original, matterId };
    if (body.screen || body.clientId) {
      request_.message = `${original}\n\n[Contexto: pantalla ${body.screen || "inicio"}; cliente ${body.clientId || "ninguno"}; caso ${matterId || "ninguno"}]`;
    }

    if (body.mode === "plan") {
      return withCors(request, Response.json(planAgent(request_)));
    }
    if (body.mode === "auto" && body.approved !== true) {
      const plan = planAgent(request_);
      if (plan.needsApproval) return withCors(request, Response.json(plan));
    }

    const conversationId = typeof body.conversationId === "string" ? body.conversationId.slice(0, 120) : "";
    let thread = null;
    if (conversationId) {
      thread = await store.ensureThread(scope, {
        id: conversationId,
        matterId: matterId || null,
        title: threadTitle(original),
      });
      if (!thread) return withCors(request, jsonError("Conversación no encontrada.", 404));
    }

    const userMessage = {
      id: `msg-${randomUUID()}`,
      role: "user" as const,
      content: original,
      createdAt: new Date().toISOString(),
    };
    if (thread) await store.appendChatMessage(thread.id, userMessage);

    const result = await runAgent(request_);
    const assistantMessage = {
      id: `msg-${randomUUID()}`,
      role: "assistant" as const,
      content: result.content,
      createdAt: new Date().toISOString(),
      citations: result.citations,
    };
    if (thread) await store.appendChatMessage(thread.id, assistantMessage);

    return withCors(
      request,
      Response.json({
        ...result,
        conversationId: thread?.id ?? null,
        userMessageId: thread ? userMessage.id : null,
        assistantMessageId: thread ? assistantMessage.id : null,
      }),
    );
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo completar la consulta."));
  }
}

/** Edita el contenido de un mensaje persistido (borrador del chat). */
export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
    const messageId = typeof body.messageId === "string" ? body.messageId : "";
    if (!conversationId || !messageId || typeof body.content !== "string") {
      return withCors(request, jsonError("Indique la conversación, el mensaje y el texto editado.", 400));
    }
    const store = getStore();
    const thread = await store.getThread(scopeFor(auth.session), conversationId);
    if (!thread) return withCors(request, jsonError("Conversación no encontrada.", 404));
    const ok = await store.updateChatMessageContent(thread.id, messageId, body.content.slice(0, 200000));
    if (!ok) return withCors(request, jsonError("Mensaje no encontrado en la conversación.", 404));
    return withCors(request, Response.json({ ok: true }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo guardar la edición."));
  }
}

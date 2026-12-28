import { randomUUID } from "node:crypto";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore, scopeFor } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { planAgent } from "@/lib/llm/mock-agent";
import { runAgent } from "@/lib/llm/remote";
import type { AgentRequest, ChatTurn } from "@/lib/llm/types";
import type { ChatMessage } from "@/lib/types";
import { readJson } from "@/lib/validation";

const MAX_CHAT_MESSAGE_CHARS = 30_000;
const MAX_HISTORY_TURNS = 12;
const MAX_TURN_CHARS = 4_000;
const MAX_HISTORY_TOTAL_CHARS = 24_000;

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const threads = await getStore().listThreads(scopeFor(auth.session));
    const conversations = threads.slice(0, 50).map(({ firmId: _f, userId: _u, ...conv }) => {
      void _f;
      void _u;
      return conv;
    });
    return withCors(request, Response.json({ conversations }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudieron cargar las conversaciones."));
  }
}

function threadTitle(message: string) {
  const clean = message.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 47)}…` : clean || "Nueva conversación";
}

function buildRecentHistory(messages: Array<Pick<ChatMessage, "role" | "content">> | ChatTurn[] | undefined): ChatTurn[] {
  if (!Array.isArray(messages) || !messages.length) return [];
  const valid = messages
    .filter((m): m is ChatTurn => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && Boolean(m.content.trim()))
    .slice(-MAX_HISTORY_TURNS);
  const selected: ChatTurn[] = [];
  let usedChars = 0;
  for (let i = valid.length - 1; i >= 0; i -= 1) {
    const content = valid[i].content.trim().slice(0, MAX_TURN_CHARS);
    if (usedChars + content.length > MAX_HISTORY_TOTAL_CHARS && selected.length > 0) break;
    selected.unshift({ role: valid[i].role === "assistant" ? "assistant" : "user", content });
    usedChars += content.length;
  }
  return selected;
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
    if (original.length > MAX_CHAT_MESSAGE_CHARS) {
      return withCors(
        request,
        jsonError(`La consulta supera el límite de ${MAX_CHAT_MESSAGE_CHARS.toLocaleString("es-PE")} caracteres.`, 400),
      );
    }
    const store = getStore();
    const scope = scopeFor(auth.session);

    // El caso y el cliente deben existir en el estudio antes de llamar al LLM.
    const matterId =
      typeof body.matterId === "string" && body.matterId && (await store.getCase(scope.firmId, body.matterId))
        ? body.matterId
        : "";
    const clientId =
      typeof body.clientId === "string" && body.clientId && (await store.getClient(scope.firmId, body.clientId))
        ? body.clientId
        : "";

    const request_: AgentRequest = {
      ...body,
      message: original,
      query: original,
      matterId,
      clientId: clientId || undefined,
    };
    if (body.screen || clientId) {
      request_.message = `${original}\n\n[Contexto: pantalla ${body.screen || "inicio"}; cliente ${clientId || "ninguno"}; caso ${matterId || "ninguno"}]`;
    }

    if (body.mode === "plan") {
      return withCors(request, Response.json(planAgent(request_)));
    }
    if (body.mode === "auto" && body.approved !== true) {
      const plan = planAgent(request_);
      if (plan.needsApproval) return withCors(request, Response.json(plan));
    }

    const conversationId = typeof body.conversationId === "string" ? body.conversationId.trim().slice(0, 120) : "";
    let thread = null;
    if (conversationId) {
      thread = await store.ensureThread(scope, {
        id: conversationId,
        matterId: matterId || null,
        title: threadTitle(original),
      });
      if (!thread) return withCors(request, jsonError("Conversación no encontrada.", 404));
    }

    request_.history = thread ? buildRecentHistory(thread.messages) : buildRecentHistory(body.history);

    const userCreatedAt = new Date().toISOString();
    const result = await runAgent(request_);

    const userMessage = {
      id: `msg-${randomUUID()}`,
      role: "user" as const,
      content: original,
      createdAt: userCreatedAt,
    };
    const assistantMessage = {
      id: `msg-${randomUUID()}`,
      role: "assistant" as const,
      content: result.content,
      createdAt: new Date().toISOString(),
      citations: result.citations,
    };
    if (thread) {
      await store.appendChatMessage(thread.id, userMessage);
      await store.appendChatMessage(thread.id, assistantMessage);
    }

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

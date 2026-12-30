import { citationsFromIds } from "@/lib/citations";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import type { AgentRequest, AgentResult, ChatTurn } from "@/lib/llm/types";
import type { RetrievalInfo } from "@/lib/types";
import { planAgent, runMockAgent } from "@/lib/llm/mock-agent";
import { LONG_MAX_TOKENS, anthropicModel, callAnthropicMessages } from "@/lib/llm/anthropic";
import { describeError, resolveLlmProvider, type LlmProvider } from "@/lib/llm/config";
import { callOpenAIChat } from "@/lib/llm/openai";
import { ALEXIA_CONVERSATION_STYLE, buildAlexiaSystemPrompt } from "@/lib/llm/prompt";

/** El chat puede redactar escritos largos: presupuesto amplio para thinking + texto. */
export const CHAT_MAX_TOKENS = LONG_MAX_TOKENS;

/** Fuentes del corpus relevantes para la consulta original (sin el bloque de contexto de pantalla). */
export function retrievedContext(request: AgentRequest) {
  const ranked = getLegalSourceAdapter().rank({
    query: request.query ?? request.message,
    sourceNames: request.sourceNames ?? null,
    limit: 5,
  });
  const hits = ranked.hits;
  const attachments = (request.attachments ?? [])
    .map((file) => `### ${file.name}\n${file.text.slice(0, 6000)}`)
    .join("\n\n");
  const sources = hits
    .map(
      (item, index) =>
        `[${index + 1}] ${item.entity} ${item.caseNumber}: ${item.title}. Extracto: ${item.excerpt}`,
    )
    .join("\n");
  const retrieval: RetrievalInfo = { terms: ranked.terms, matched: hits.length, corpus: "demo" };
  return { hits, attachments, sources, retrieval };
}

/** System prompt del chat de Alexia (conocimiento de plataforma + dominio legal peruano + fecha en Lima). */
export function systemPrompt(today?: string) {
  return buildAlexiaSystemPrompt({
    role: "Alexia, asistente jurídica",
    today,
    instructions: [
      ALEXIA_CONVERSATION_STYLE,
      "Reglas del chat:",
      "- Para citar fuentes del contexto recuperado usa [n] con el número de la lista de fuentes recuperadas, junto a la afirmación que respaldan; nunca inventes números.",
      "- Si no hay fuentes recuperadas y la respuesta depende de una, dilo en una frase (\"no encontré una fuente indexada para esta consulta\") y no uses marcadores [n].",
      "- Para remitir a un módulo escribe su ruta, por ejemplo /jurisprudencia o /plazos; hazlo solo cuando sea el siguiente paso útil.",
      "- Si no hay soporte suficiente en las fuentes ni en conocimiento verificable, dilo y sugiere consultar /jurisprudencia o /fuentes.",
      "- Usa la pantalla, el caso, el cliente y el historial previo de la conversación para mantener continuidad entre turnos, sin repetir lo ya dicho.",
    ],
  });
}

function userMessage(request: AgentRequest, sources: string, attachments: string) {
  return `Consulta:\n${request.message}\n\nPantalla: ${request.screen || "(no indicada)"}\nCaso: ${request.matterId || "(ninguno)"}\nCliente: ${request.clientId || "(ninguno)"}\n\nFuentes recuperadas:\n${sources || "(ninguna)"}\n\nAdjuntos:\n${attachments || "(ninguno)"}`;
}

/**
 * Normaliza turnos previos asegurando roles alternados user/assistant que empiecen en user
 * y terminen en assistant para que el turno user actual quede bien encadenado en Anthropic y OpenAI.
 */
export function normalizeHistoryMessages(history: ChatTurn[] | undefined): ChatTurn[] {
  if (!Array.isArray(history) || !history.length) return [];
  const merged: ChatTurn[] = [];
  for (const turn of history) {
    if ((turn.role !== "user" && turn.role !== "assistant") || typeof turn.content !== "string") continue;
    const text = turn.content.trim();
    if (!text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      prev.content = `${prev.content}\n\n${text}`;
    } else {
      merged.push({ role: turn.role, content: text });
    }
  }
  while (merged.length && merged[0].role !== "user") {
    merged.shift();
  }
  while (merged.length && merged[merged.length - 1].role !== "assistant") {
    merged.pop();
  }
  return merged;
}

export function verifyCitations(content: string, allowedIds: string[]) {
  const citations = citationsFromIds(allowedIds);
  // Solo se adjuntan citas si el texto de la respuesta menciona al menos un marcador [n] válido.
  const mentioned = citations.some((_, index) => content.includes(`[${index + 1}]`));
  return mentioned ? citations : [];
}

async function callOpenAI(request: AgentRequest): Promise<AgentResult> {
  const { hits, attachments, sources, retrieval } = retrievedContext(request);
  const prior = normalizeHistoryMessages(request.history);
  const content = await callOpenAIChat({
    temperature: 0.2,
    maxTokens: CHAT_MAX_TOKENS,
    messages: [
      { role: "system", content: systemPrompt() },
      ...prior,
      { role: "user", content: userMessage(request, sources, attachments) },
    ],
  });
  if (!content) throw new Error("OpenAI no devolvió texto");
  return {
    provider: "openai",
    content,
    citations: verifyCitations(
      content,
      hits.map((item) => item.id),
    ),
    steps: planAgent(request).plan.map((step) => ({ ...step, status: "hecho" })),
    retrieval,
  };
}

async function callAnthropic(request: AgentRequest): Promise<AgentResult> {
  const { hits, attachments, sources, retrieval } = retrievedContext(request);
  const prior = normalizeHistoryMessages(request.history);
  const data = await callAnthropicMessages({
    model: anthropicModel(),
    maxTokens: CHAT_MAX_TOKENS,
    system: systemPrompt(),
    messages: [...prior, { role: "user", content: userMessage(request, sources, attachments) }],
  });
  const content = data.text.trim();
  if (!content) throw new Error("Anthropic no devolvió texto");
  return {
    provider: "anthropic",
    content,
    citations: verifyCitations(
      content,
      hits.map((item) => item.id),
    ),
    steps: planAgent(request).plan.map((step) => ({ ...step, status: "hecho" })),
    retrieval,
  };
}

/**
 * Proveedor efectivo. LLM_PROVIDER y las llaves se limpian de espacios/comillas.
 * auto (o vacío/ inválido): anthropic si hay ANTHROPIC_API_KEY, luego openai, luego mock.
 * Los avisos de configuración se registran una sola vez por proceso.
 */
export function resolveProvider(): LlmProvider {
  return resolveLlmProvider();
}

export async function runAgent(request: AgentRequest): Promise<AgentResult> {
  const provider = resolveProvider();
  try {
    if (provider === "openai") return await callOpenAI(request);
    if (provider === "anthropic") return await callAnthropic(request);
  } catch (error) {
    console.error(`[LexIA LLM] Alexia cayó al motor de demostración (${provider}): ${describeError(error)}`);
    const fallback = runMockAgent(request);
    return {
      ...fallback,
      content: `${fallback.content}\n\n_El proveedor remoto no estuvo disponible; se usó el motor de demostración._`,
    };
  }
  return runMockAgent(request);
}

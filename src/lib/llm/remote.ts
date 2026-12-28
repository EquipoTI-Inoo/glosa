import { citationsFromIds } from "@/lib/citations";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import type { AgentRequest, AgentResult } from "@/lib/llm/types";
import type { RetrievalInfo } from "@/lib/types";
import { planAgent, runMockAgent } from "@/lib/llm/mock-agent";
import { LONG_MAX_TOKENS, anthropicModel, callAnthropicMessages } from "@/lib/llm/anthropic";
import { describeError, resolveLlmProvider, type LlmProvider } from "@/lib/llm/config";
import { callOpenAIChat } from "@/lib/llm/openai";
import { buildAlexiaSystemPrompt } from "@/lib/llm/prompt";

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
      "Reglas del chat:",
      "- Para citar fuentes del contexto recuperado usa [n] con el número de la lista de fuentes recuperadas; nunca inventes números.",
      "- Si no hay fuentes recuperadas, dilo expresamente (\"no encontré una fuente indexada para esta consulta\") y no uses marcadores [n].",
      "- Puedes usar Markdown simple (negritas, listas, encabezados breves). Para remitir a un módulo escribe su ruta, por ejemplo /jurisprudencia o /plazos.",
      "- Si no hay soporte suficiente en las fuentes ni en conocimiento verificable, dilo y sugiere consultar Jurisprudencia y normas o Fuentes.",
      "- Usa la pantalla, el caso y el cliente indicados para orientar la respuesta y sugerir el módulo de LexIA adecuado para el siguiente paso.",
      "- Cierra recordando que el resultado requiere revisión de un abogado.",
    ],
  });
}

function userMessage(request: AgentRequest, sources: string, attachments: string) {
  return `Consulta:\n${request.message}\n\nPantalla: ${request.screen || "(no indicada)"}\nCaso: ${request.matterId || "(ninguno)"}\nCliente: ${request.clientId || "(ninguno)"}\n\nFuentes recuperadas:\n${sources || "(ninguna)"}\n\nAdjuntos:\n${attachments || "(ninguno)"}`;
}

function verifyCitations(content: string, allowedIds: string[]) {
  const citations = citationsFromIds(allowedIds);
  // Se conserva el orden de la lista para que [n] del texto siga apuntando a la ficha correcta.
  const mentioned = citations.some((_, index) => content.includes(`[${index + 1}]`));
  return mentioned ? citations : citations.slice(0, 2);
}

async function callOpenAI(request: AgentRequest): Promise<AgentResult> {
  const { hits, attachments, sources, retrieval } = retrievedContext(request);
  const content = await callOpenAIChat({
    temperature: 0.2,
    maxTokens: CHAT_MAX_TOKENS,
    messages: [
      { role: "system", content: systemPrompt() },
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
  const data = await callAnthropicMessages({
    model: anthropicModel(),
    maxTokens: CHAT_MAX_TOKENS,
    system: systemPrompt(),
    messages: [{ role: "user", content: userMessage(request, sources, attachments) }],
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

/** Llamadas a la API de mensajes de Anthropic con timeout y uso real de tokens. */

import { anthropicApiKey, envValue, httpErrorFrom, logNetworkError } from "@/lib/llm/config";

/** Opus 5.6 con thinking adaptativo puede tardar bastante más de 20 s en respuestas largas. */
export const LLM_TIMEOUT_MS = 60000;

/** Modelo principal (chat, reuniones, revisor, agentes de tier alto) si ANTHROPIC_MODEL no está definido. */
export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-6";
export const DEFAULT_SONNET_MODEL = "claude-sonnet-4-5";
export const DEFAULT_HAIKU_MODEL = "claude-haiku-4-5";

/**
 * max_tokens mínimos. Opus 5.6 usa thinking adaptativo siempre activo y ese razonamiento
 * consume max_tokens antes del texto visible: con valores bajos la respuesta llega cortada o vacía.
 */
export const MIN_MAX_TOKENS = 4096;
export const LONG_MAX_TOKENS = 8192;

export function anthropicModel() {
  return envValue("ANTHROPIC_MODEL") || DEFAULT_ANTHROPIC_MODEL;
}

export function sonnetModel() {
  return envValue("ANTHROPIC_SONNET_MODEL") || anthropicModel();
}

export function haikuModel() {
  return envValue("ANTHROPIC_HAIKU_MODEL") || DEFAULT_HAIKU_MODEL;
}

/** Hay llave de Anthropic utilizable (ya limpia de espacios/comillas). */
export function hasAnthropicKey() {
  return Boolean(anthropicApiKey());
}

export type LlmUsage = { inputTokens: number; outputTokens: number };

export type AnthropicResult = {
  text: string;
  model: string;
  usage: LlmUsage | null;
};

/** Precio estimado en US$ por millón de tokens (entrada / salida). Ajuste si cambia la tarifa. */
const PRICE_PER_MTOK: Array<{ match: RegExp; input: number; output: number }> = [
  { match: /opus-5-6/i, input: 4, output: 20 },
  { match: /haiku/i, input: 1, output: 5 },
  { match: /opus/i, input: 5, output: 25 },
  { match: /sonnet/i, input: 3, output: 15 },
  { match: /gpt-4\.1-mini|gpt-4o-mini/i, input: 0.4, output: 1.6 },
  { match: /gpt-4\.1|gpt-4o/i, input: 2, output: 8 },
];

/** Tarifa si el modelo no coincide con ningún patrón: la del modelo principal (Opus 5.6). */
const DEFAULT_PRICE = PRICE_PER_MTOK[0];

export function estimateCostUsd(model: string, usage: LlmUsage | null) {
  if (!usage) return 0;
  const price = PRICE_PER_MTOK.find((item) => item.match.test(model)) ?? DEFAULT_PRICE;
  const cost = (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export function parseUsage(raw: unknown): LlmUsage | null {
  if (!raw || typeof raw !== "object") return null;
  const usage = raw as { input_tokens?: unknown; output_tokens?: unknown };
  const inputTokens = Number(usage.input_tokens);
  const outputTokens = Number(usage.output_tokens);
  if (!Number.isFinite(inputTokens) || !Number.isFinite(outputTokens)) return null;
  return { inputTokens, outputTokens };
}

/** Concatena todos los bloques { type: "text" } e ignora thinking, redacted_thinking, tool_use, etc. */
export function extractText(content: unknown): string {
  if (!Array.isArray(content)) return "";
  return content
    .filter(
      (block): block is { type: "text"; text: string } =>
        Boolean(block) && typeof block === "object" && block.type === "text" && typeof block.text === "string",
    )
    .map((block) => block.text)
    .join("");
}

export async function callAnthropicMessages(input: {
  model: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  /** Incluye el presupuesto de thinking adaptativo: use ≥ MIN_MAX_TOKENS (LONG_MAX_TOKENS para textos largos). */
  maxTokens: number;
  timeoutMs?: number;
}): Promise<AnthropicResult> {
  const timeoutMs = input.timeoutMs ?? LLM_TIMEOUT_MS;
  let response: Response;
  try {
    response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "x-api-key": anthropicApiKey(),
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      // Opus 5.6 rechaza temperature/top_p/top_k con HTTP 400: no se envían.
      body: JSON.stringify({
        model: input.model,
        max_tokens: input.maxTokens,
        system: input.system,
        messages: input.messages,
      }),
    });
  } catch (error) {
    logNetworkError("anthropic", error, timeoutMs);
    throw error;
  }
  if (!response.ok) throw await httpErrorFrom("anthropic", response);
  const data = (await response.json()) as { content?: unknown; usage?: unknown; model?: string };
  return { text: extractText(data.content), model: data.model || input.model, usage: parseUsage(data.usage) };
}

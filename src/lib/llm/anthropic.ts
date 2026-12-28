/** Llamadas a la API de mensajes de Anthropic con timeout y uso real de tokens. */

export const LLM_TIMEOUT_MS = 20000;

export const DEFAULT_SONNET_MODEL = "claude-sonnet-4-5";
export const DEFAULT_HAIKU_MODEL = "claude-haiku-4-5";

export function sonnetModel() {
  return process.env.ANTHROPIC_MODEL || DEFAULT_SONNET_MODEL;
}

export function haikuModel() {
  return process.env.ANTHROPIC_HAIKU_MODEL || DEFAULT_HAIKU_MODEL;
}

export type LlmUsage = { inputTokens: number; outputTokens: number };

export type AnthropicResult = {
  text: string;
  model: string;
  usage: LlmUsage | null;
};

/** Precio estimado en US$ por millón de tokens (entrada / salida). Ajuste si cambia la tarifa. */
const PRICE_PER_MTOK: Array<{ match: RegExp; input: number; output: number }> = [
  { match: /haiku/i, input: 1, output: 5 },
  { match: /opus/i, input: 5, output: 25 },
  { match: /sonnet/i, input: 3, output: 15 },
];

export function estimateCostUsd(model: string, usage: LlmUsage | null) {
  if (!usage) return 0;
  const price = PRICE_PER_MTOK.find((item) => item.match.test(model)) ?? PRICE_PER_MTOK[2];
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

export async function callAnthropicMessages(input: {
  model: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  maxTokens: number;
  temperature?: number;
  timeoutMs?: number;
}): Promise<AnthropicResult> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(input.timeoutMs ?? LLM_TIMEOUT_MS),
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY ?? "",
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      max_tokens: input.maxTokens,
      temperature: input.temperature ?? 0.2,
      system: input.system,
      messages: input.messages,
    }),
  });
  if (!response.ok) throw new Error(`Anthropic respondió ${response.status}`);
  const data = (await response.json()) as {
    content?: { type: string; text?: string }[];
    usage?: unknown;
    model?: string;
  };
  const text = data.content?.find((block) => block.type === "text")?.text ?? "";
  return { text, model: data.model || input.model, usage: parseUsage(data.usage) };
}

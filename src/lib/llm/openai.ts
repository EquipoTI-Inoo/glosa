/** Llamadas a Chat Completions de OpenAI con llave/modelo saneados, timeout y logs sin secretos. */

import { LLM_TIMEOUT_MS, type LlmUsage } from "@/lib/llm/anthropic";
import { httpErrorFrom, logNetworkError, openaiApiKey, openaiModel } from "@/lib/llm/config";

export type OpenAIResult = {
  text: string;
  model: string;
  usage: LlmUsage | null;
};

function parseOpenAIUsage(raw: unknown): LlmUsage | null {
  if (!raw || typeof raw !== "object") return null;
  const usage = raw as { prompt_tokens?: unknown; completion_tokens?: unknown };
  const inputTokens = Number(usage.prompt_tokens);
  const outputTokens = Number(usage.completion_tokens);
  if (!Number.isFinite(inputTokens) || !Number.isFinite(outputTokens)) return null;
  return { inputTokens, outputTokens };
}

export async function callOpenAIChatWithUsage(input: {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  /** Tope de tokens de salida (max_completion_tokens). */
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<OpenAIResult> {
  const timeoutMs = input.timeoutMs ?? LLM_TIMEOUT_MS;
  const requestedModel = openaiModel();
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Authorization: `Bearer ${openaiApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: requestedModel,
        temperature: input.temperature ?? 0.2,
        ...(input.maxTokens ? { max_completion_tokens: input.maxTokens } : {}),
        messages: input.messages,
      }),
    });
  } catch (error) {
    logNetworkError("openai", error, timeoutMs);
    throw error;
  }
  if (!response.ok) throw await httpErrorFrom("openai", response);
  const data = (await response.json()) as {
    model?: string;
    usage?: unknown;
    choices?: { message?: { content?: string } }[];
  };
  return {
    text: data.choices?.[0]?.message?.content?.trim() ?? "",
    model: data.model || requestedModel,
    usage: parseOpenAIUsage(data.usage),
  };
}

export async function callOpenAIChat(input: {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<string> {
  const result = await callOpenAIChatWithUsage(input);
  return result.text;
}

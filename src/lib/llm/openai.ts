/** Llamadas a Chat Completions de OpenAI con llave/modelo saneados, timeout y logs sin secretos. */

import { LLM_TIMEOUT_MS } from "@/lib/llm/anthropic";
import { httpErrorFrom, logNetworkError, openaiApiKey, openaiModel } from "@/lib/llm/config";

export async function callOpenAIChat(input: {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  /** Tope de tokens de salida (max_completion_tokens). */
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<string> {
  const timeoutMs = input.timeoutMs ?? LLM_TIMEOUT_MS;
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
        model: openaiModel(),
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
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

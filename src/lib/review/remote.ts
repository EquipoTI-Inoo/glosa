import { reviewContract } from "@/lib/review/engine";
import type { Finding } from "@/lib/types";
import { LLM_TIMEOUT_MS, callAnthropicMessages, sonnetModel } from "@/lib/llm/anthropic";

function parseFindings(raw: string): Finding[] | null {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as Array<Partial<Finding>>;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed
      .filter((item) => item.title && item.original && item.proposed)
      .map((item, index) => ({
        id: item.id || `llm-${index + 1}`,
        severity: item.severity === "alto" || item.severity === "bajo" ? item.severity : "medio",
        title: String(item.title),
        explanation: String(item.explanation ?? ""),
        location: String(item.location ?? "Documento"),
        original: String(item.original),
        proposed: String(item.proposed),
        suggested: String(item.proposed),
        citationIds: Array.isArray(item.citationIds) ? item.citationIds.map(String) : [],
        status: "abierto" as const,
      }));
  } catch {
    return null;
  }
}

async function reviewWithAnthropic(text: string): Promise<Finding[] | null> {
  const data = await callAnthropicMessages({
    model: sonnetModel(),
    maxTokens: 1800,
    temperature: 0.1,
    system:
      "Eres Alexia, revisora jurídica de LexIA. Responde solo un JSON con un arreglo de hallazgos. Cada hallazgo: id, severity (alto|medio|bajo), title, explanation, location, original, proposed, citationIds. Textos en español.",
    messages: [{ role: "user", content: `Revisa este contrato y propone correcciones:\n\n${text.slice(0, 12000)}` }],
  });
  return parseFindings(data.text);
}

async function reviewWithOpenAI(text: string): Promise<Finding[] | null> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.1,
      messages: [
        {
          role: "system",
          content:
            "Eres Alexia, revisora jurídica de LexIA. Responde solo un JSON con un arreglo de hallazgos. Cada hallazgo: id, severity (alto|medio|bajo), title, explanation, location, original, proposed, citationIds. Textos en español.",
        },
        { role: "user", content: `Revisa este contrato y propone correcciones:\n\n${text.slice(0, 12000)}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`OpenAI respondió ${response.status}`);
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return parseFindings(data.choices?.[0]?.message?.content ?? "");
}

export async function reviewDocument(text: string): Promise<{ findings: Finding[]; provider: "anthropic" | "openai" | "mock" }> {
  const local = reviewContract(text).map((finding) => ({ ...finding, suggested: finding.proposed }));
  const preferAnthropic = Boolean(process.env.ANTHROPIC_API_KEY) && (process.env.LLM_PROVIDER || "auto") !== "mock";
  const preferOpenAI = Boolean(process.env.OPENAI_API_KEY) && (process.env.LLM_PROVIDER || "auto") !== "mock";

  if (preferAnthropic && (process.env.LLM_PROVIDER || "auto") !== "openai") {
    try {
      const remote = await reviewWithAnthropic(text);
      if (remote?.length) {
        const merged = new Map<string, Finding>(local.map((item) => [item.id, item]));
        for (const item of remote) merged.set(item.id, item);
        return { findings: [...merged.values()], provider: "anthropic" };
      }
    } catch {
      /* fallback */
    }
  }

  if (preferOpenAI && (process.env.LLM_PROVIDER === "openai" || !preferAnthropic)) {
    try {
      const remote = await reviewWithOpenAI(text);
      if (remote?.length) {
        const merged = new Map<string, Finding>(local.map((item) => [item.id, item]));
        for (const item of remote) merged.set(item.id, item);
        return { findings: [...merged.values()], provider: "openai" };
      }
    } catch {
      /* fallback */
    }
  }

  return { findings: local, provider: "mock" };
}

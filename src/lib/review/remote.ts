import { citationFromSource } from "@/lib/citations";
import { jurisprudence } from "@/lib/data/jurisprudence";
import { normalizeFindingAction, reviewContract } from "@/lib/review/engine";
import type { Finding } from "@/lib/types";
import { LONG_MAX_TOKENS, anthropicModel, callAnthropicMessages } from "@/lib/llm/anthropic";
import { canUseProvider, describeError, resolveLlmProvider } from "@/lib/llm/config";
import { callOpenAIChat } from "@/lib/llm/openai";
import { buildAlexiaSystemPrompt } from "@/lib/llm/prompt";

const VALID_CITATION_IDS = jurisprudence.map((item) => item.id);

function reviewSystem() {
  return buildAlexiaSystemPrompt({
    role: "Alexia, revisora jurídica (módulo Revisor y redline)",
    instructions: [
      "Formato: responde solo un JSON con un arreglo de hallazgos. Cada hallazgo: id, severity (alto|medio|bajo), title, explanation, location, original, proposed, citationIds.",
      "original debe ser texto literal del documento; proposed es la redacción que reemplaza a original, en estilo jurídico formal peruano.",
      "Si la corrección consiste en eliminar el pasaje, deja proposed vacío (\"\"); nunca escribas instrucciones como 'Eliminar…' o 'Revisar…' en proposed.",
      `citationIds: usa solo ids existentes de esta lista cuando respalden directamente el hallazgo (${VALID_CITATION_IDS.join(", ")}); si ninguno aplica, devuelve [].`,
      "En explanation fundamenta con la norma peruana aplicable solo si estás seguro; si requiere verificación, indícalo.",
    ],
  });
}

function parseFindings(raw: string): Finding[] | null {
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as Array<Partial<Finding>>;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed
      .filter((item) => item.title && item.original && typeof item.proposed === "string")
      .map((item, index) => normalizeFindingAction({
        id: item.id || `llm-${index + 1}`,
        severity: item.severity === "alto" || item.severity === "bajo" ? item.severity : "medio",
        title: String(item.title),
        explanation: String(item.explanation ?? ""),
        location: String(item.location ?? "Documento"),
        original: String(item.original),
        proposed: String(item.proposed),
        suggested: String(item.proposed),
        citationIds: Array.isArray(item.citationIds)
          ? item.citationIds.map(String).filter((id) => citationFromSource(id) !== null)
          : [],
        status: "abierto" as const,
      }));
  } catch {
    return null;
  }
}

async function reviewWithAnthropic(text: string): Promise<Finding[] | null> {
  const data = await callAnthropicMessages({
    model: anthropicModel(),
    maxTokens: LONG_MAX_TOKENS,
    system: reviewSystem(),
    messages: [{ role: "user", content: `Revisa este contrato y propone correcciones:\n\n${text.slice(0, 12000)}` }],
  });
  return parseFindings(data.text);
}

async function reviewWithOpenAI(text: string): Promise<Finding[] | null> {
  const content = await callOpenAIChat({
    temperature: 0.1,
    maxTokens: LONG_MAX_TOKENS,
    messages: [
      { role: "system", content: reviewSystem() },
      { role: "user", content: `Revisa este contrato y propone correcciones:\n\n${text.slice(0, 12000)}` },
    ],
  });
  return parseFindings(content);
}

export async function reviewDocument(text: string): Promise<{ findings: Finding[]; provider: "anthropic" | "openai" | "mock" }> {
  const local = reviewContract(text).map((finding) => ({ ...finding, suggested: finding.proposed }));
  const preferred = resolveLlmProvider();
  if (preferred === "mock") return { findings: local, provider: "mock" };

  // Primero el proveedor resuelto; si falla, el otro solo si tiene llave.
  const order = (preferred === "anthropic" ? ["anthropic", "openai"] : ["openai", "anthropic"]) as Array<
    "anthropic" | "openai"
  >;
  for (const provider of order) {
    if (!canUseProvider(provider)) continue;
    try {
      const remote = provider === "anthropic" ? await reviewWithAnthropic(text) : await reviewWithOpenAI(text);
      if (remote?.length) {
        const merged = new Map<string, Finding>(local.map((item) => [item.id, item]));
        for (const item of remote) merged.set(item.id, item);
        return { findings: [...merged.values()], provider };
      }
    } catch (error) {
      console.error(`[LexIA LLM] Revisor: falló ${provider}, se usa el motor local: ${describeError(error)}`);
    }
  }

  return { findings: local, provider: "mock" };
}

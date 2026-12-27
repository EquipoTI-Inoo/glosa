import { citationsFromIds } from "@/lib/citations";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import type { AgentRequest, AgentResult } from "@/lib/llm/types";
import { planAgent, runMockAgent } from "@/lib/llm/mock-agent";

function retrievedContext(request: AgentRequest) {
  const hits = getLegalSourceAdapter()
    .search({ query: request.message, sourceNames: request.sourceNames ?? null })
    .slice(0, 5);
  const attachments = (request.attachments ?? [])
    .map((file) => `### ${file.name}\n${file.text.slice(0, 6000)}`)
    .join("\n\n");
  const sources = hits
    .map(
      (item) =>
        `[${item.id}] ${item.entity} ${item.caseNumber}: ${item.title}. Extracto: ${item.excerpt}`,
    )
    .join("\n");
  return { hits, attachments, sources };
}

function systemPrompt() {
  return [
    "Eres Alexia, asistente jurídica de LexIA para un estudio jurídico peruano.",
    "Responde en español. La IA propone y el abogado decide.",
    "Solo puedes citar fuentes cuyo identificador aparezca en el contexto recuperado, usando [n] en el texto.",
    "Si no hay soporte, dilo. No inventes expedientes ni artículos.",
    "Cierra recordando que el resultado requiere revisión de un abogado.",
  ].join(" ");
}

function verifyCitations(content: string, allowedIds: string[]) {
  const citations = citationsFromIds(allowedIds);
  const mentioned = citations.filter((_, index) => content.includes(`[${index + 1}]`));
  return mentioned.length ? mentioned : citations.slice(0, 2);
}

async function callOpenAI(request: AgentRequest): Promise<AgentResult> {
  const { hits, attachments, sources } = retrievedContext(request);
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt() },
        {
          role: "user",
          content: `Consulta:\n${request.message}\n\nPantalla: ${request.screen || "(no indicada)"}\nCaso: ${request.matterId || "(ninguno)"}\nCliente: ${request.clientId || "(ninguno)"}\n\nFuentes recuperadas:\n${sources}\n\nAdjuntos:\n${attachments || "(ninguno)"}`,
        },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`OpenAI respondió ${response.status}`);
  }
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("OpenAI no devolvió texto");
  return {
    provider: "openai",
    content,
    citations: verifyCitations(
      content,
      hits.map((item) => item.id),
    ),
    steps: planAgent(request).plan.map((step) => ({ ...step, status: "hecho" })),
  };
}

async function callAnthropic(request: AgentRequest): Promise<AgentResult> {
  const { hits, attachments, sources } = retrievedContext(request);
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY ?? "",
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
      max_tokens: 1200,
      temperature: 0.2,
      system: systemPrompt(),
      messages: [
        {
          role: "user",
          content: `Consulta:\n${request.message}\n\nPantalla: ${request.screen || "(no indicada)"}\nCaso: ${request.matterId || "(ninguno)"}\nCliente: ${request.clientId || "(ninguno)"}\n\nFuentes recuperadas:\n${sources}\n\nAdjuntos:\n${attachments || "(ninguno)"}`,
        },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`Anthropic respondió ${response.status}`);
  }
  const data = (await response.json()) as {
    content?: { type: string; text?: string }[];
  };
  const content = data.content?.find((block) => block.type === "text")?.text?.trim();
  if (!content) throw new Error("Anthropic no devolvió texto");
  return {
    provider: "anthropic",
    content,
    citations: verifyCitations(
      content,
      hits.map((item) => item.id),
    ),
    steps: planAgent(request).plan.map((step) => ({ ...step, status: "hecho" })),
  };
}

export function resolveProvider(): "mock" | "openai" | "anthropic" {
  const configured = (process.env.LLM_PROVIDER || "auto").toLowerCase();
  if (configured === "mock") return "mock";
  if (configured === "openai" && process.env.OPENAI_API_KEY) return "openai";
  if (configured === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (configured === "auto") {
    if (process.env.ANTHROPIC_API_KEY) return "anthropic";
    if (process.env.OPENAI_API_KEY) return "openai";
  }
  return "mock";
}

export async function runAgent(request: AgentRequest): Promise<AgentResult> {
  const provider = resolveProvider();
  try {
    if (provider === "openai") return await callOpenAI(request);
    if (provider === "anthropic") return await callAnthropic(request);
  } catch {
    const fallback = runMockAgent(request);
    return {
      ...fallback,
      content: `${fallback.content}\n\n_El proveedor remoto no estuvo disponible; se usó el motor de demostración._`,
    };
  }
  return runMockAgent(request);
}

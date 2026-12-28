import { analyzeMeeting } from "@/lib/modules/meetings";
import { LONG_MAX_TOKENS, anthropicModel, callAnthropicMessages } from "@/lib/llm/anthropic";
import { canUseProvider, describeError, resolveLlmProvider } from "@/lib/llm/config";
import { callOpenAIChat } from "@/lib/llm/openai";
import { buildAlexiaSystemPrompt } from "@/lib/llm/prompt";
import { isIsoDate } from "@/lib/validation";
import type { MeetingAnalysisResult } from "@/lib/meetings/types";

function participantsFrom(text: string) {
  const line = text.split(/\n+/).find((item) => /asistentes?:/i.test(item));
  if (!line) return [];
  return line
    .replace(/.*asistentes?:\s*/i, "")
    .split(/,| y /)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function analyzeMeetingHeuristic(text: string): MeetingAnalysisResult {
  const base = analyzeMeeting(text);
  const participants = participantsFrom(text);
  const summary = [
    "Resumen ejecutivo",
    base.agreements.length
      ? `Se identificaron ${base.agreements.length} acuerdos.`
      : "No hay acuerdos explícitos; conviene precisarlos antes de circular la minuta.",
    base.risks.length ? `Riesgos: ${base.risks.length}.` : "Sin riesgos explícitos en el texto.",
    base.questions.length ? `Preguntas abiertas: ${base.questions.length}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    summary,
    minute: `${summary}\n\n${base.minute}`,
    agreements: base.agreements,
    risks: base.risks,
    questions: base.questions,
    participants,
    email: base.email,
    provider: "heuristic",
  };
}

function parseAnalysis(raw: string, provider: "anthropic" | "openai"): MeetingAnalysisResult | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as Partial<MeetingAnalysisResult> & {
      openQuestions?: string[];
      emailDraft?: string;
    };
    if (!parsed.summary && !parsed.minute) return null;
    return {
      summary: String(parsed.summary ?? parsed.minute ?? ""),
      minute: String(parsed.minute ?? parsed.summary ?? ""),
      agreements: Array.isArray(parsed.agreements)
        ? parsed.agreements.map((item, index) => ({
            id: item.id || `agr-${index}`,
            text: String(item.text ?? ""),
            owner: String(item.owner ?? "Por asignar"),
            dueDate: isIsoDate(item.dueDate) ? item.dueDate : "",
          }))
        : [],
      risks: Array.isArray(parsed.risks) ? parsed.risks.map(String) : [],
      questions: Array.isArray(parsed.questions)
        ? parsed.questions.map(String)
        : Array.isArray(parsed.openQuestions)
          ? parsed.openQuestions.map(String)
          : [],
      participants: Array.isArray(parsed.participants) ? parsed.participants.map(String) : [],
      email: String(parsed.email ?? parsed.emailDraft ?? ""),
      provider,
    };
  } catch {
    return null;
  }
}

function meetingSystemPrompt() {
  return buildAlexiaSystemPrompt({
    role: "Alexia, secretaria jurídica (módulo Notas y reuniones)",
    instructions: [
      "Formato: responde solo JSON con: summary, minute, agreements[{id,text,owner,dueDate}], risks[], questions[], participants[], email.",
      "Las fechas dueDate en formato AAAA-MM-DD o vacías; si un acuerdo fija un plazo en días hábiles, calcúlalo desde hoy con calendario peruano o déjalo vacío si es incierto.",
      "El correo es un borrador: el abogado lo revisa antes de enviar nada al cliente.",
    ],
  });
}

export async function analyzeMeetingSmart(text: string): Promise<MeetingAnalysisResult> {
  const fallback = analyzeMeetingHeuristic(text);
  const preferred = resolveLlmProvider();
  if (preferred === "mock") return fallback;

  const prompt = `Analiza esta reunión y propone minuta, acuerdos, riesgos, preguntas y correo:\n\n${text.slice(0, 12000)}`;
  const order = (preferred === "anthropic" ? ["anthropic", "openai"] : ["openai", "anthropic"]) as Array<
    "anthropic" | "openai"
  >;

  for (const provider of order) {
    if (!canUseProvider(provider)) continue;
    try {
      if (provider === "anthropic") {
        const data = await callAnthropicMessages({
          model: anthropicModel(),
          maxTokens: LONG_MAX_TOKENS,
          system: meetingSystemPrompt(),
          messages: [{ role: "user", content: prompt }],
        });
        const parsed = parseAnalysis(data.text, "anthropic");
        if (parsed) return parsed;
      } else {
        const content = await callOpenAIChat({
          temperature: 0.1,
          maxTokens: LONG_MAX_TOKENS,
          messages: [
            { role: "system", content: meetingSystemPrompt() },
            { role: "user", content: prompt },
          ],
        });
        const parsed = parseAnalysis(content, "openai");
        if (parsed) return parsed;
      }
    } catch (error) {
      console.error(`[LexIA LLM] Reuniones: falló ${provider}, probando respaldo: ${describeError(error)}`);
    }
  }
  return fallback;
}

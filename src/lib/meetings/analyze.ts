import { analyzeMeeting } from "@/lib/modules/meetings";
import { callAnthropicMessages, sonnetModel } from "@/lib/llm/anthropic";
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

function parseAnalysis(raw: string): MeetingAnalysisResult | null {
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
      provider: "anthropic",
    };
  } catch {
    return null;
  }
}

export async function analyzeMeetingSmart(text: string): Promise<MeetingAnalysisResult> {
  const fallback = analyzeMeetingHeuristic(text);
  if (!process.env.ANTHROPIC_API_KEY) return fallback;
  try {
    const data = await callAnthropicMessages({
      model: sonnetModel(),
      maxTokens: 1600,
      temperature: 0.1,
      system:
        "Eres Alexia, secretaria jurídica de LexIA. Responde solo JSON con: summary, minute, agreements[{id,text,owner,dueDate}], risks[], questions[], participants[], email. Las fechas dueDate en formato AAAA-MM-DD o vacías. Español. El abogado revisa antes de enviar nada al cliente.",
      messages: [{ role: "user", content: `Analiza esta reunión y propone minuta, acuerdos, riesgos, preguntas y correo:\n\n${text.slice(0, 12000)}` }],
    });
    const parsed = parseAnalysis(data.text);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

import { extractDates } from "@/lib/dates";
import type { Agreement, MeetingAnalysis } from "@/lib/modules/types";

function linesOf(text: string) {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function analyzeMeeting(text: string): MeetingAnalysis {
  const lines = linesOf(text);
  const agreements: Agreement[] = lines
    .filter((line) => /^(acordamos|se acord[oó]|el cliente acepta)/i.test(line))
    .map((line, index) => {
      const date = extractDates(line)[0]?.iso ?? "";
      const ownerMatch = line.match(
        /(Elena Vargas|Mateo Ríos|Lucía Paredes|el cliente|la demandada)/i,
      );
      return {
        id: `agr-${index}`,
        text: line.replace(/^acordamos:\s*/i, ""),
        owner: ownerMatch?.[1] ?? "Por asignar",
        dueDate: date,
      };
    });

  const risks = lines.filter((line) => /^riesgo:/i.test(line)).map((line) => line.replace(/^riesgo:\s*/i, ""));
  const questions = lines
    .filter((line) => /^(pregunta:|pendiente:)/i.test(line) || line.includes("?"))
    .map((line) => line.replace(/^(pregunta:|pendiente:)\s*/i, ""));

  const minute = [
    "Minuta de reunión",
    "",
    ...lines.slice(0, 4),
    "",
    agreements.length
      ? `Se registraron ${agreements.length} acuerdos con responsable y fecha cuando el texto lo permite.`
      : "No se identificaron acuerdos explícitos. Conviene precisar responsables antes de circular la minuta.",
  ].join("\n");

  const email = [
    "Estimados:",
    "",
    "Les comparto la minuta de la reunión y los puntos que quedaron a cargo del estudio y del cliente.",
    "",
    ...agreements.map(
      (item) =>
        `• ${item.text} Responsable: ${item.owner}${item.dueDate ? `. Fecha: ${item.dueDate}` : ""}.`,
    ),
    "",
    risks.length ? "Riesgos que conviene tener presentes:" : "",
    ...risks.map((risk) => `• ${risk}`),
    "",
    "Quedo atenta a sus comentarios. Este borrador requiere revisión del abogado a cargo.",
    "",
    "Saludos cordiales,",
  ]
    .filter((line, index, all) => line !== "" || all[index - 1] !== "")
    .join("\n");

  return { minute, agreements, risks, questions, email };
}

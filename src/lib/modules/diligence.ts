import type { DiligenceCell, DiligenceDoc, DiligenceField, DiligenceRow } from "@/lib/modules/types";

function excerptAround(text: string, pattern: RegExp) {
  const match = text.match(pattern);
  if (!match || match.index === undefined) return "";
  let start = Math.max(0, match.index - 48);
  while (start > 0 && /\S/.test(text[start - 1] ?? "") && /\S/.test(text[start] ?? "")) start -= 1;
  let end = Math.min(text.length, match.index + match[0].length + 110);
  while (end < text.length && /\S/.test(text[end] ?? "") && /\S/.test(text[end - 1] ?? "")) end += 1;
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function sentenceAfter(text: string, heading: RegExp) {
  const match = text.match(heading);
  if (!match || match.index === undefined) return "";
  const rest = text.slice(match.index + match[0].length).replace(/^\s+/, "");
  const sentence = rest.split(/\n\s*\n|\n(?=[A-ZÁÉÍÓÚÑ]{3,}\.)/)[0] ?? rest;
  return sentence.replace(/\s+/g, " ").trim().slice(0, 140);
}

function cell(value: string, excerpt: string): DiligenceCell {
  return { value: value || "No consta", excerpt: excerpt || "No se halló un pasaje equivalente en el documento." };
}

export function reviewDiligenceDoc(doc: DiligenceDoc): DiligenceRow {
  const text = doc.text;
  const parties = [...text.matchAll(/([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9 .,&-]{6,}(?:S\.A\.C\.|S\.A\.|PARTNERS))/g)].map(
    (match) => match[1].trim(),
  );
  const uniqueParties = [...new Set(parties)].slice(0, 2);
  const amount = text.match(/(?:S\/|US\$)\s?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?/);
  const currencies = new Set((text.match(/S\/|US\$/g) ?? []).map((item) => item));
  const penalty = sentenceAfter(text, /penalidad[^\n]*/i) || text.match(/penalidad[^\n.]{8,80}/i)?.[0];
  const arbitration = /arbitraje/i.test(text)
    ? /Cámara de Comercio de Lima/i.test(text)
      ? "Arbitraje CCL"
      : "Arbitraje ambiguo"
    : "Sin arbitraje";
  const data = /Ley 29733/i.test(text) ? "Cita Ley 29733" : "Sin Ley 29733";
  const term =
    text.match(/hasta el [^\n.]+/i)?.[0] ??
    text.match(/\d+\s*\([^)]+\)\s*(?:meses|años|días)/i)?.[0] ??
    sentenceAfter(text, /(?:plazo|vigencia)[^\n]*/i);

  let risk: DiligenceRow["risk"] = "bajo";
  if (currencies.size > 1 || /80%|a elección del demandante/i.test(text) || data.startsWith("Sin")) risk = "alto";
  else if (arbitration.includes("ambiguo") || /250,000/.test(text)) risk = "medio";

  const cells: Record<DiligenceField, DiligenceCell> = {
    parte: cell(uniqueParties.join(" / "), excerptAround(text, /S\.A\.C\.|PARTNERS/)),
    vigencia: cell(term || "", excerptAround(text, /hasta el|plazo|vigencia/i)),
    monto: cell(amount?.[0] ?? "", excerptAround(text, /S\/|US\$/)),
    penalidad: cell(penalty || "Sin penalidad", excerptAround(text, /penalidad/i)),
    arbitraje: cell(arbitration, excerptAround(text, /arbitraje|controversia|jueces/i)),
    datos: cell(data, excerptAround(text, /29733|datos personales/i)),
    riesgo: cell(risk === "alto" ? "Alto" : risk === "medio" ? "Medio" : "Bajo", doc.name),
  };

  return { id: doc.id, name: doc.name, risk, cells };
}

export function diligenceCsv(rows: DiligenceRow[]) {
  const header = ["Documento", "Parte contraria", "Vigencia", "Monto/Moneda", "Penalidad", "Cláusula arbitral", "Ley 29733", "Riesgo"];
  const lines = rows.map((row) =>
    [
      row.name,
      row.cells.parte.value,
      row.cells.vigencia.value,
      row.cells.monto.value,
      row.cells.penalidad.value,
      row.cells.arbitraje.value,
      row.cells.datos.value,
      row.cells.riesgo.value,
    ]
      .map((value) => `"${value.replaceAll('"', '""')}"`)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}

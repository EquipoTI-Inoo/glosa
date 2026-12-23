export type DocumentExtraction = {
  title: string;
  wordCount: number;
  charCount: number;
  readingMinutes: number;
  summary: string;
  keyPoints: string[];
  parties: string[];
  dates: string[];
  amounts: string[];
  norms: string[];
  obligations: string[];
};

export type DiffLine = {
  type: "equal" | "added" | "removed";
  text: string;
};

export type DocumentComparison = {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  equalCount: number;
  similarityPct: number;
};

export type DocRequestItem = {
  id: string;
  docKind: "Jurisprudencia" | "Legislación" | "Resolución administrativa" | "Doctrina";
  reference: string;
  organ: string;
  notes: string;
  requestedAt: string;
  status: "En búsqueda (6 h hábiles)" | "Localizado (demo)";
};

function uniqueLimit(values: string[], max = 8): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const clean = raw.replace(/\s+/g, " ").trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

export function analyzeDocument(text: string, title = "Documento sin título"): DocumentExtraction {
  const clean = text.replace(/\r\n/g, "\n").trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const charCount = clean.length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));

  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const summary =
    sentences.slice(0, 3).join(" ") ||
    "El documento es demasiado breve para generar un resumen estructurado.";

  const keyPoints = sentences
    .filter((s) =>
      /(cláusula|obligación|plazo|penalidad|resolución|indemnización|responsabilidad|confidencialidad|arbitraje|pago|renta|despido|fallo|resuelve)/i.test(
        s,
      ),
    )
    .slice(0, 5);

  const fallbackKeyPoints = keyPoints.length > 0 ? keyPoints : sentences.slice(0, 4);

  const partiesMatches = [
    ...clean.matchAll(/([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ\s.&-]{2,50}(?:S\.A\.C\.|S\.A\.|S\.R\.L\.|E\.I\.R\.L\.|S\.A\.A\.))/g),
    ...clean.matchAll(/(?:EL ARRENDADOR|LA ARRENDATARIA|EL CLIENTE|EL PROVEEDOR|EL EMPLEADOR|EL TRABAJADOR|DEMANDANTE|DEMANDADO)[:\s]+([^.,\n]{3,60})/gi),
  ].map((m) => m[1] ?? m[0]);

  const dateMatches = [
    ...clean.matchAll(/\b\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+\d{4}\b/gi),
    ...clean.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g),
    ...clean.matchAll(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g),
  ].map((m) => m[0]);

  const amountMatches = [
    ...clean.matchAll(/(?:S\/|PEN|USD|US\$|EUR|€)\s?\d[\d,.]*/gi),
    ...clean.matchAll(/\b\d[\d,.]*\s*(?:UIT|URP|soles|dólares|euros)\b/gi),
  ].map((m) => m[0]);

  const normMatches = [
    ...clean.matchAll(/(?:Art(?:ículo|\.)?\s*\d+[°º]?\s*(?:del\s+Código\s+(?:Civil|Procesal\s+Civil|Penal|Tributario))?)/gi),
    ...clean.matchAll(/(?:Ley\s*(?:N\.?°\s*)?\d{4,5}|D\.?\s*L\.?\s*(?:N\.?°\s*)?\d{3,4}|D\.?\s*S\.?\s*(?:N\.?°\s*)?\d{3}-\d{4}-[A-Z]+)/gi),
  ].map((m) => m[0]);

  const obligations = sentences
    .filter((s) => /(deberá|se obliga|queda obligado|corresponde|plazo de|bajo apercibimiento|penalidad)/i.test(s))
    .slice(0, 6);

  return {
    title,
    wordCount,
    charCount,
    readingMinutes,
    summary,
    keyPoints: fallbackKeyPoints,
    parties: uniqueLimit(partiesMatches, 6),
    dates: uniqueLimit(dateMatches, 8),
    amounts: uniqueLimit(amountMatches, 8),
    norms: uniqueLimit(normMatches, 8),
    obligations,
  };
}

export function compareDocuments(textA: string, textB: string): DocumentComparison {
  const a = textA
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const b = textB
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ type: "equal", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: "removed", text: a[i] });
      i++;
    } else {
      lines.push({ type: "added", text: b[j] });
      j++;
    }
  }
  while (i < m) lines.push({ type: "removed", text: a[i++] });
  while (j < n) lines.push({ type: "added", text: b[j++] });

  const equalCount = lines.filter((l) => l.type === "equal").length;
  const addedCount = lines.filter((l) => l.type === "added").length;
  const removedCount = lines.filter((l) => l.type === "removed").length;
  const totalBase = Math.max(1, equalCount + Math.max(addedCount, removedCount));
  const similarityPct = Math.round((equalCount / totalBase) * 100);

  return { lines, addedCount, removedCount, equalCount, similarityPct };
}

export const sampleAssistantDocs = [
  {
    id: "doc-servicios-v1",
    title: "Contrato de Servicios Tecnológicos — Versión 1 (Proveedor)",
    text: `CONTRATO DE PRESTACIÓN DE SERVICIOS TECNOLÓGICOS
Celebrado el 15 de enero de 2026 entre Inversiones Andinas S.A.C. (EL CLIENTE) y Soluciones Nube Perú S.A.C. (EL PROVEEDOR).
CLÁUSULA SEGUNDA: El plazo del contrato es de 12 meses contados desde el 01 de febrero de 2026, renovable automáticamente salvo preaviso de 60 días.
CLÁUSULA TERCERA: La retribución mensual asciende a USD 4,800 más IGV, pagaderos dentro de los 5 días hábiles de emitida la factura.
CLÁUSULA QUINTA: En caso de mora en el pago, EL CLIENTE deberá abonar una penalidad diaria de S/ 1,500 conforme al Artículo 1341 del Código Civil.
CLÁUSULA SÉPTIMA: EL PROVEEDOR limita su responsabilidad total a 1 mes de facturación, excluyendo daños indirectos.
CLÁUSULA OCTAVA: El tratamiento de datos personales se regirá por la Ley N.° 29733 y el D.S. 016-2024-JUS, debiendo notificarse incidentes en 48 horas.
CLÁUSULA DÉCIMA: Toda controversia se someterá a arbitraje de derecho ante el Centro de Arbitraje de la Cámara de Comercio de Lima bajo el D.L. 1071.`,
  },
  {
    id: "doc-servicios-v2",
    title: "Contrato de Servicios Tecnológicos — Versión 2 (Contrapropuesta Estudio)",
    text: `CONTRATO DE PRESTACIÓN DE SERVICIOS TECNOLÓGICOS
Celebrado el 15 de enero de 2026 entre Inversiones Andinas S.A.C. (EL CLIENTE) y Soluciones Nube Perú S.A.C. (EL PROVEEDOR).
CLÁUSULA SEGUNDA: El plazo del contrato es de 12 meses contados desde el 01 de febrero de 2026, sin renovación automática; cualquier prórroga requiere adenda escrita.
CLÁUSULA TERCERA: La retribución mensual asciende a USD 4,500 más IGV, pagaderos dentro de los 15 días calendario de recibida la factura conforme.
CLÁUSULA QUINTA: En caso de mora en el pago, se aplicará únicamente el interés legal del BCRP, sujeto al control del Artículo 1346 del Código Civil.
CLÁUSULA SÉPTIMA: EL PROVEEDOR responderá hasta por el 100% del monto anual del contrato, sin tope en casos de dolo, culpa inexcusable o brecha de datos.
CLÁUSULA OCTAVA: El tratamiento de datos personales se regirá por la Ley N.° 29733 y el D.S. 016-2024-JUS, debiendo notificarse incidentes en 24 horas al CLIENTE y en 48 horas a la ANPD.
CLÁUSULA DÉCIMA: Toda controversia se someterá a arbitraje de derecho ante el Centro de Arbitraje de la Cámara de Comercio de Lima bajo el D.L. 1071.`,
  },
];

export const seedDocRequests: DocRequestItem[] = [
  {
    id: "req-1",
    docKind: "Jurisprudencia",
    reference: "Casación N.° 19402-2023-LIMA (Sala Civil Transitoria)",
    organ: "Corte Suprema de Justicia",
    notes: "Criterio sobre resolución por excesiva onerosidad de la prestación en arrendamiento comercial.",
    requestedAt: "2026-12-20",
    status: "Localizado (demo)",
  },
  {
    id: "req-2",
    docKind: "Resolución administrativa",
    reference: "Resolución Directoral N.° 118-2025-JUS/DGTAIPD",
    organ: "ANPD / MINJUSDH",
    notes: "Sanción por transferencia internacional de datos sin cláusulas contractuales tipo.",
    requestedAt: "2026-12-22",
    status: "En búsqueda (6 h hábiles)",
  },
];

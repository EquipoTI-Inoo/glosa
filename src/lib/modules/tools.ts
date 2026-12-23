export type DictionaryEntry = {
  id: string;
  term: string;
  area: "Civil" | "Procesal" | "Laboral" | "Tributario" | "Societario" | "Constitucional" | "Arbitraje";
  definition: string;
  normRef: string;
  related: string[];
};

export const LEGAL_DICTIONARY: DictionaryEntry[] = [
  {
    id: "dict-1",
    term: "Allanamiento futuro",
    area: "Civil",
    definition:
      "Cláusula incorporada en contratos de arrendamiento con firmas legalizadas mediante la cual el arrendatario se allana anticipadamente a la eventual demanda de desalojo por vencimiento de plazo o falta de pago.",
    normRef: "Art. 594 CPC (mod. por Ley N.° 30201)",
    related: ["Desalojo", "Arrendamiento", "Lanzamiento"],
  },
  {
    id: "dict-2",
    term: "Caducidad",
    area: "Procesal",
    definition:
      "Institución que extingue simultáneamente el derecho y la acción por el transcurso del plazo fijado en la ley. A diferencia de la prescripción, puede declararse de oficio y no admite interrupción ni suspensión salvo imposibilidad de reclamar.",
    normRef: "Arts. 2003 a 2007 del Código Civil",
    related: ["Prescripción extintiva", "Impugnación de acuerdos"],
  },
  {
    id: "dict-3",
    term: "Cláusula penal",
    area: "Civil",
    definition:
      "Pacto accesorio por el cual se fija anticipadamente una prestación indemnizatoria para el supuesto de incumplimiento, cumplimiento tardío o defectuoso de la obligación principal.",
    normRef: "Arts. 1341 a 1350 del Código Civil",
    related: ["Reducción equitativa", "Mora", "Daños y perjuicios"],
  },
  {
    id: "dict-4",
    term: "Convenio arbitral patológico",
    area: "Arbitraje",
    definition:
      "Cláusula arbitral redactada de manera oscura, incompleta o contradictoria que dificulta o impide la constitución del tribunal arbitral o la determinación de la institución administradora.",
    normRef: "Art. 13 del D.L. N.° 1071 (Ley de Arbitraje)",
    related: ["Excepción de convenio arbitral", "Laudo arbitral"],
  },
  {
    id: "dict-5",
    term: "Desnaturalización contractual",
    area: "Laboral",
    definition:
      "Situación en la que un contrato civil (como locación de servicios) o laboral sujeto a modalidad encubre en la práctica una relación laboral a plazo indeterminado con subordinación.",
    normRef: "Art. 77 del D.S. 003-97-TR y Principio de Primacía de la Realidad",
    related: ["Primacía de la realidad", "Subordinación", "Locación de servicios"],
  },
  {
    id: "dict-6",
    term: "Fehaciencia de operaciones",
    area: "Tributario",
    definition:
      "Exigencia probatoria en sede tributaria que obliga al contribuyente a demostrar con sustento documental mínimo que la operación facturada se realizó efectivamente en la realidad económica.",
    normRef: "Art. 37 LIR y jurisprudencia del Tribunal Fiscal",
    related: ["Crédito fiscal", "Principio de causalidad"],
  },
  {
    id: "dict-7",
    term: "Intimación en mora",
    area: "Civil",
    definition:
      "Requerimiento judicial o extrajudicial que dirige el acreedor al deudor para exigir el cumplimiento de una obligación vencida, constituyéndolo en mora salvo supuestos de mora automática.",
    normRef: "Art. 1333 del Código Civil",
    related: ["Resolución contractual", "Carta notarial"],
  },
  {
    id: "dict-8",
    term: "Laudo arbitral",
    area: "Arbitraje",
    definition:
      "Decisión definitiva emitida por el tribunal arbitral que resuelve la controversia sometida a arbitraje. Tiene valor de cosa juzgada y solo puede cuestionarse mediante recurso de anulación por causales taxativas.",
    normRef: "Arts. 59 y 62 del D.L. N.° 1071",
    related: ["Recurso de anulación", "Convenio arbitral patológico"],
  },
  {
    id: "dict-9",
    term: "Litisconsorcio necesario",
    area: "Procesal",
    definition:
      "Pluralidad de sujetos en la posición demandante o demandada cuando la decisión judicial afectará de manera uniforme a todos ellos, siendo indispensable su emplazamiento válido.",
    normRef: "Art. 93 del Código Procesal Civil",
    related: ["Emplazamiento", "Debido proceso"],
  },
  {
    id: "dict-10",
    term: "Principio de primacía de la realidad",
    area: "Laboral",
    definition:
      "Principio del Derecho del Trabajo según el cual, en caso de discordancia entre lo que ocurre en los hechos y lo consignado en documentos o contratos, prevalece lo que sucede en la práctica.",
    normRef: "Jurisprudencia del TC y Art. 23.2 NLPT",
    related: ["Desnaturalización contractual", "Subordinación"],
  },
  {
    id: "dict-11",
    term: "Ratio decidendi",
    area: "Constitucional",
    definition:
      "Razón determinante o fundamento jurídico indispensable sobre el cual se sustenta la parte resolutiva de una sentencia o precedente vinculante.",
    normRef: "Doctrina procesal constitucional y Art. VI TP CPCo",
    related: ["Obiter dicta", "Precedente vinculante"],
  },
  {
    id: "dict-12",
    term: "Resolución por autoridad del acreedor",
    area: "Civil",
    definition:
      "Mecanismo extrajudicial que permite resolver un contrato con prestaciones recíprocas mediante carta notarial otorgando un plazo no menor de quince días bajo apercibimiento de resolución.",
    normRef: "Art. 1429 del Código Civil",
    related: ["Cláusula resolutoria expresa", "Intimación en mora"],
  },
  {
    id: "dict-13",
    term: "Responsabilidad solidaria de directores",
    area: "Societario",
    definition:
      "Deber de responder ilimitada y solidariamente ante la sociedad, accionistas y terceros por los daños y perjuicios causados por acuerdos o actos contrarios a la ley, al estatuto o realizados con dolo o abuso de facultades.",
    normRef: "Art. 177 de la Ley General de Sociedades (Ley N.° 26887)",
    related: ["Caducidad", "Impugnación de acuerdos"],
  },
  {
    id: "dict-14",
    term: "UIT (Unidad Impositiva Tributaria)",
    area: "Tributario",
    definition:
      "Valor de referencia utilizado en el Perú para determinar impuestos, infracciones, multas, tasas judiciales (vía URP) y cuantías procesales.",
    normRef: "Norma XV del Título Preliminar del Código Tributario",
    related: ["URP", "Cuantía procesal"],
  },
];

export function searchDictionary(query: string, area: DictionaryEntry["area"] | "Todas" = "Todas") {
  const q = query
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();

  return LEGAL_DICTIONARY.filter((entry) => {
    if (area !== "Todas" && entry.area !== area) return false;
    if (!q) return true;
    const text = `${entry.term} ${entry.definition} ${entry.normRef} ${entry.related.join(" ")}`
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase();
    return text.includes(q);
  });
}

export type CurrencyUnit = "PEN" | "USD" | "EUR" | "UIT" | "URP";

/**
 * Reference exchange rates clearly marked as demo values (not live SBS feed).
 * Base: 1 unit in PEN.
 */
export const DEMO_RATES_IN_PEN: Record<CurrencyUnit, { rate: number; label: string }> = {
  PEN: { rate: 1, label: "Sol peruano (S/)" },
  USD: { rate: 3.75, label: "Dólar estadounidense (USD · ref. demo)" },
  EUR: { rate: 4.05, label: "Euro (EUR · ref. demo)" },
  UIT: { rate: 5350, label: "UIT Perú (S/ 5,350 · ref. demo)" },
  URP: { rate: 535, label: "URP (10% UIT = S/ 535 · ref. demo)" },
};

export function convertCurrencyOrUnit(amount: number, from: CurrencyUnit, to: CurrencyUnit): number {
  if (!Number.isFinite(amount)) return 0;
  const inPen = amount * DEMO_RATES_IN_PEN[from].rate;
  return inPen / DEMO_RATES_IN_PEN[to].rate;
}

const LEGAL_GLOSSARY_PAIRS: [string, string][] = [
  ["cláusula penal", "liquidated damages clause"],
  ["cláusula resolutoria expresa", "express termination clause"],
  ["resolución contractual", "contract termination"],
  ["incumplimiento", "breach of contract"],
  ["fuerza mayor", "force majeure"],
  ["caso fortuito", "act of God"],
  ["arrendamiento", "lease agreement"],
  ["arrendador", "lessor"],
  ["arrendatario", "lessee"],
  ["locación de servicios", "independent contractor agreement"],
  ["confidencialidad", "confidentiality"],
  ["protección de datos personales", "personal data protection"],
  ["arbitraje de derecho", "arbitration at law"],
  ["laudo arbitral", "arbitral award"],
  ["demanda", "claim / complaint"],
  ["apelación", "appeal"],
  ["casación", "cassation appeal"],
  ["daños y perjuicios", "damages"],
  ["responsabilidad solidaria", "joint and several liability"],
  ["dolo o culpa inexcusable", "willful misconduct or gross negligence"],
  ["buena fe", "good faith"],
  ["plazo de vigencia", "term of effectiveness"],
  ["carta notarial", "notarized notice"],
  ["poder judicial", "Judiciary"],
  ["jurisdicción", "jurisdiction"],
  ["ley aplicable", "governing law"],
  ["derecho de defensa", "right of defense"],
  ["debido proceso", "due process"],
  ["el cliente", "the Client"],
  ["el proveedor", "the Provider"],
  ["las partes", "the Parties"],
  ["se obliga a", "undertakes to"],
  ["deberá", "shall"],
];

export function translateLegalText(
  text: string,
  direction: "es-en" | "en-es",
): { translated: string; matchedTerms: { source: string; target: string }[] } {
  const input = text.trim();
  if (!input) return { translated: "", matchedTerms: [] };

  let output = input;
  const matchedTerms: { source: string; target: string }[] = [];

  const pairs = [...LEGAL_GLOSSARY_PAIRS].sort((a, b) => {
    const srcA = direction === "es-en" ? a[0] : a[1];
    const srcB = direction === "es-en" ? b[0] : b[1];
    return srcB.length - srcA.length;
  });

  for (const [es, en] of pairs) {
    const source = direction === "es-en" ? es : en;
    const target = direction === "es-en" ? en : es;
    const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?<![A-Za-zÁÉÍÓÚÑáéíóúñ])${escaped}(?![A-Za-zÁÉÍÓÚÑáéíóúñ])`, "gi");
    if (regex.test(output)) {
      matchedTerms.push({ source, target });
      output = output.replace(regex, target);
    }
  }

  return { translated: output, matchedTerms };
}

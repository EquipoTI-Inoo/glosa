export type IdentifiedParty = {
  /** Razón social o nombre de la persona. Vacío si el documento solo nombra el rol. */
  name: string;
  /** Rol contractual o procesal (Comitente, Locador, Arrendador, Cliente, Demandante…). */
  role?: string;
  kind: "persona jurídica" | "persona natural" | "rol";
};

export type StructuredSummary = {
  docType: string;
  parties: string[];
  object: string | null;
  term: string | null;
  amounts: string[];
  keyObligations: string[];
};

export type DocumentExtraction = {
  title: string;
  wordCount: number;
  charCount: number;
  readingMinutes: number;
  /** Resumen en texto (derivado de `structured`). Vacío si no hay documento. */
  summary: string;
  structured: StructuredSummary | null;
  keyPoints: string[];
  parties: string[];
  partyDetails: IdentifiedParty[];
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

const LEGAL_SUFFIX = String.raw`(?:S\.\s?A\.\s?C\.|S\.\s?A\.\s?A\.|S\.\s?C\.\s?R\.\s?L\.|S\.\s?R\.\s?L\.|E\.\s?I\.\s?R\.\s?L\.|S\.\s?A\.|S\.\s?C\.)`;

/** Roles contractuales y procesales reconocidos (forma canónica). */
const ROLE_WORDS: Record<string, string> = {
  comitente: "Comitente",
  locador: "Locador",
  locadora: "Locador",
  arrendador: "Arrendador",
  arrendadora: "Arrendador",
  arrendatario: "Arrendatario",
  arrendataria: "Arrendatario",
  contratante: "Contratante",
  contratista: "Contratista",
  cliente: "Cliente",
  proveedor: "Proveedor",
  empleador: "Empleador",
  empleadora: "Empleador",
  trabajador: "Trabajador",
  trabajadora: "Trabajador",
  comprador: "Comprador",
  compradora: "Comprador",
  vendedor: "Vendedor",
  vendedora: "Vendedor",
  mutuante: "Mutuante",
  mutuatario: "Mutuatario",
  demandante: "Demandante",
  demandado: "Demandado",
  demandada: "Demandado",
};
const ROLE_ALT = Object.keys(ROLE_WORDS).join("|");

/** Palabras que nunca forman parte del nombre de una parte (verbos, cláusulas, conectores). */
const NAME_BREAKERS = new Set([
  "entre", "celebrado", "celebrada", "celebran", "conste", "por", "con", "y", "e", "el", "la", "los", "las",
  "de", "del", "al", "en", "que", "se", "su", "sus", "un", "una", "parte", "otra", "cláusula", "clausula",
  "contrato", "documento", "presente",
]);
const NAME_CONNECTORS = new Set(["de", "del", "la", "las", "los", "&"]);
const NOISE_RE = /(deberá|debera|penalidad|responsabilidad|abonar|pagar|limita|obliga|cláusula|clausula|plazo|monto|factur|daños|indemniz)/i;

function isCapitalized(word: string) {
  return /^[A-ZÁÉÍÓÚÑ&]/.test(word);
}

function cleanName(value: string) {
  return value.replace(/\s+/g, " ").replace(/^[\s,;:()"“”-]+|[\s,;:("“”-]+$/g, "").trim();
}

/** Recorre hacia atrás desde el sufijo societario y toma solo palabras en mayúscula inicial. */
function companyNameBefore(text: string, suffixIndex: number) {
  const before = text.slice(Math.max(0, suffixIndex - 120), suffixIndex);
  const tokens = before.split(/(\s+)/);
  const kept: string[] = [];
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    if (!token) continue;
    if (/^\s+$/.test(token)) {
      if (/\n/.test(token)) break;
      kept.unshift(" ");
      continue;
    }
    if (/[:;()"“”]|[.,]$/.test(token)) break;
    const lower = token.toLowerCase();
    if (NAME_CONNECTORS.has(lower) && kept.some((item) => item.trim())) {
      kept.unshift(token);
      continue;
    }
    if (!isCapitalized(token) || NAME_BREAKERS.has(lower) || ROLE_WORDS[lower]) break;
    kept.unshift(token);
  }
  let words = kept.join("").trim().split(/\s+/).filter(Boolean);
  while (words.length && NAME_CONNECTORS.has(words[0].toLowerCase())) words = words.slice(1);
  return words.join(" ");
}

function canonicalRole(raw: string) {
  return ROLE_WORDS[raw.toLowerCase()] ?? null;
}

/**
 * Partes reales del documento: razones sociales con forma societaria, personas
 * naturales (representantes, «don/doña») y roles contractuales. Excluye fragmentos
 * de cláusulas (penalidades, límites de responsabilidad, etc.).
 */
export function extractParties(text: string): IdentifiedParty[] {
  const parties: IdentifiedParty[] = [];
  const byName = new Map<string, IdentifiedParty>();
  const add = (party: IdentifiedParty) => {
    const name = cleanName(party.name);
    if (name && (NOISE_RE.test(name) || name.length > 90 || name.split(/\s+/).length > 10)) return;
    const key = name.toLowerCase();
    if (name) {
      const existing = byName.get(key);
      if (existing) {
        if (!existing.role && party.role) existing.role = party.role;
        return;
      }
      const item = { ...party, name };
      byName.set(key, item);
      parties.push(item);
      return;
    }
    if (party.role && !parties.some((item) => item.role === party.role)) parties.push({ ...party, name: "" });
  };

  // 1) Razones sociales con forma societaria y rol cercano: "X S.A.C. (EL CLIENTE)" o "EL LOCADOR: X S.A.C.".
  const suffixRe = new RegExp(`(?<![A-Za-zÁÉÍÓÚÑáéíóúñ])${LEGAL_SUFFIX}`, "g");
  for (const match of text.matchAll(suffixRe)) {
    const index = match.index ?? 0;
    const base = companyNameBefore(text, index);
    if (!base) continue;
    const name = `${base} ${match[0].replace(/\s/g, "")}`;
    const baseStart = text.lastIndexOf(base, index);
    const after = text.slice(index + match[0].length, index + match[0].length + 140);
    const before = text.slice(Math.max(0, baseStart - 60), Math.max(0, baseStart));
    const roleAfter =
      after.match(new RegExp(`^\\s*[,(]?\\s*\\(?\\s*(?:EL|LA)\\s+(${ROLE_ALT})\\b`, "i"))?.[1] ??
      after.match(new RegExp(`(?:se\\s+denominar[áa]|en\\s+adelante)\\s+(?:EL|LA)\\s+(${ROLE_ALT})\\b`, "i"))?.[1];
    const roleBefore = before.match(new RegExp(`(?:(?:EL|LA)\\s+)?(${ROLE_ALT})\\s*:\\s*$`, "i"))?.[1];
    const role = canonicalRole(roleAfter ?? roleBefore ?? "") ?? undefined;
    // "FONDO AUSTRAL PARTNERS y INVERSIONES … S.A.C.": la primera parte no tiene forma societaria.
    const lineStart = text.lastIndexOf("\n", baseStart) + 1;
    const partner = text
      .slice(lineStart, Math.max(lineStart, baseStart))
      .match(/(?:^|,\s*|\s)((?:[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&.-]*\s+){1,6})y\s+$/u)?.[1];
    if (partner) {
      const partnerName = partner.trim();
      const tokens = partnerName.split(/\s+/);
      if (tokens.length >= 2 && tokens.every((token) => isCapitalized(token) && !NAME_BREAKERS.has(token.toLowerCase()))) {
        add({ name: partnerName, kind: "persona jurídica" });
      }
    }
    add({ name, role, kind: "persona jurídica" });
  }

  // 2) "EL COMITENTE: Nombre…" cuando el nombre no tiene forma societaria.
  const labelRe = new RegExp(`(?:EL|LA)\\s+(${ROLE_ALT})\\s*:\\s*([^,.;\\n]{3,80})`, "gi");
  for (const match of text.matchAll(labelRe)) {
    const role = canonicalRole(match[1]) ?? undefined;
    const name = cleanName(match[2]);
    if (!name || !isCapitalized(name) || NOISE_RE.test(name)) continue;
    if ([...byName.values()].some((item) => name.toLowerCase().startsWith(item.name.toLowerCase().slice(0, 12)))) continue;
    add({ name, role, kind: "persona natural" });
  }

  // 3) Personas naturales: "representada por María Elena Quispe Rojas", "don Juan Pérez".
  const personRe =
    /(?:representad[oa]\s+por|(?:^|\s)(?:don|doña|señor|señora|Sr\.|Sra\.))\s+((?:[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\s?){2,5})/g;
  for (const match of text.matchAll(personRe)) {
    add({ name: match[1], role: "Representante", kind: "persona natural" });
  }

  // 4) Roles contractuales mencionados sin nombre identificable.
  const roleOnlyRe = new RegExp(`\\b(?:EL|LA)\\s+(${ROLE_ALT})\\b`, "g");
  for (const match of text.matchAll(roleOnlyRe)) {
    if (match[0] !== match[0].toUpperCase()) continue;
    const role = canonicalRole(match[1]);
    if (role && !parties.some((item) => item.role === role)) add({ name: "", role, kind: "rol" });
  }

  return parties.slice(0, 8);
}

export function formatParty(party: IdentifiedParty) {
  if (!party.name) return `${party.role} (rol contractual, sin nombre en el texto)`;
  return party.role ? `${party.name} — ${party.role}` : party.name;
}

function detectDocType(clean: string, title: string) {
  const firstLine = clean.split("\n").find((line) => line.trim())?.trim() ?? "";
  const pattern =
    /\b(contrato|acuerdo|convenio|adenda|addendum|sentencia|resoluci[oó]n|casaci[oó]n|demanda|carta notarial|poder|acta|escrito)\b[^.\n]{0,70}/i;
  const fromLine = firstLine.match(pattern)?.[0];
  const fromText = clean.slice(0, 600).match(pattern)?.[0];
  const raw = (fromLine ?? fromText ?? "").replace(/\s+(que celebran|celebrado|entre)\b.*$/i, "").trim();
  if (!raw) return title && title !== "Documento sin título" ? title : "Documento sin tipo identificado";
  const lower = raw.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function shorten(value: string, max = 220) {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function stripClauseLabel(sentence: string) {
  return sentence.replace(/^(?:CL[ÁA]USULA\s+)?[A-ZÁÉÍÓÚÑ]+[.:]\s*(?:[A-ZÁÉÍÓÚÑ ]+\s*[.:]\s*)?/u, "").trim();
}

/** Divide en oraciones sin cortar abreviaturas frecuentes (Av., Jr., N.°, S.A.C., Art.). */
export function splitSentences(clean: string) {
  const guarded = clean.replace(
    /\b(Av|Jr|Calle|Sr|Sra|Srta|Dr|Dra|Ing|Lic|Abog|Mz|Lt|Dpto|Of|N|Nro|Art|Arts|Inc|Exp|Cas|pág|págs|aprox|S\.A|S\.R\.L|E\.I\.R\.L)\./g,
    "$1\u2024",
  );
  return guarded
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"«(])|\n+/)
    .map((s) => s.replace(/\u2024/g, ".").trim())
    .filter((s) => s.length >= 25);
}

function isHeadingLike(sentence: string) {
  const letters = sentence.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
  return letters.length > 0 && letters === letters.toUpperCase() && !/[.:]\s+\S/.test(sentence.trim().replace(/[.:]$/, ""));
}

/** "Contrato de prestación de servicios tecnológicos" → "Prestación de servicios tecnológicos (según el título)". */
function objectFromDocType(docType: string) {
  const rest = docType.match(/^(?:contrato|acuerdo|convenio)\s+de\s+(.+)$/i)?.[1];
  if (!rest) return null;
  return `${rest.charAt(0).toUpperCase()}${rest.slice(1)} (según el título del documento)`;
}

function detectObject(sentences: string[]) {
  const hit = sentences.filter((s) => !isHeadingLike(s)).find((s) =>
    /(objeto|se obliga a prestar|prestar[áa]|implementar[áa]|cede en arrendamiento|se arrienda|contrata a|intercambiar[áa]n informaci[oó]n|tiene por finalidad|servicio)/i.test(s),
  );
  return hit ? shorten(stripClauseLabel(hit)) : null;
}

const NUMBER_WORD = String.raw`(?:\d+|[a-záéíóúñ]+\s*\(\d+\))`;

function detectTerm(sentences: string[]) {
  const sentence = sentences.find((s) =>
    /\bplazo\b|vigencia|\bdura\b|se ejecutar[áa] en|desde el .* hasta el|rige desde/i.test(s),
  );
  if (!sentence) return null;
  const duration = sentence.match(new RegExp(`${NUMBER_WORD}\\s+(?:meses|mes|años|año|días|día)(?:\\s+(?:calendario|hábiles))?`, "i"))?.[0];
  const range = sentence.match(/desde el\s+([^,.;]+?)\s+hasta el\s+([^,.;]+)/i);
  const parts: string[] = [];
  if (duration) parts.push(duration);
  if (range) parts.push(`del ${range[1].trim()} al ${range[2].trim()}`);
  const renewal = /renovable|renovaci[oó]n autom[aá]tica/i.test(sentence)
    ? "renovable automáticamente"
    : /sin renovaci[oó]n/i.test(sentence)
      ? "sin renovación automática"
      : null;
  if (renewal) parts.push(renewal);
  if (!parts.length) return shorten(stripClauseLabel(sentence), 160);
  return parts.join(", ");
}

/** Resumen ejecutivo estructurado en texto plano (para copiar o guardar en un caso). */
function withPeriod(value: string) {
  return /[.!?…]$/.test(value.trim()) ? value.trim() : `${value.trim()}.`;
}

export function formatStructuredSummary(structured: StructuredSummary) {
  const lines = [`Tipo de documento: ${withPeriod(structured.docType)}`];
  lines.push(`Partes: ${withPeriod(structured.parties.length ? structured.parties.join("; ") : "no identificadas en el texto")}`);
  lines.push(`Objeto: ${withPeriod(structured.object ?? "no se indica de forma expresa")}`);
  lines.push(`Plazo: ${withPeriod(structured.term ?? "no indicado")}`);
  lines.push(`Montos: ${withPeriod(structured.amounts.length ? structured.amounts.join("; ") : "no se mencionan montos")}`);
  if (structured.keyObligations.length) {
    lines.push("Obligaciones clave:");
    for (const item of structured.keyObligations) lines.push(`- ${item}`);
  } else {
    lines.push("Obligaciones clave: no se detectaron obligaciones expresas.");
  }
  return lines.join("\n");
}

export function analyzeDocument(text: string, title = "Documento sin título"): DocumentExtraction {
  const clean = text.replace(/\r\n/g, "\n").trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const charCount = clean.length;
  // Sin texto no hay lectura que estimar: 0 min (la vista muestra "—").
  const readingMinutes = wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 220));

  const sentences = splitSentences(clean);

  const keyPoints = sentences
    .filter((s) =>
      /(cláusula|obligación|plazo|penalidad|resolución|indemnización|responsabilidad|confidencialidad|arbitraje|pago|renta|despido|fallo|resuelve)/i.test(
        s,
      ),
    )
    .slice(0, 5);

  const fallbackKeyPoints = keyPoints.length > 0 ? keyPoints : sentences.slice(0, 4);

  const partyDetails = clean ? extractParties(clean) : [];

  const dateMatches = [
    ...clean.matchAll(/\b\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+\d{4}\b/gi),
    ...clean.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g),
    ...clean.matchAll(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g),
  ].map((m) => m[0]);

  const amountMatches = [
    ...clean.matchAll(/(?:S\/|PEN|USD|US\$|EUR|€)\s?\d[\d,.]*\d/gi),
    ...clean.matchAll(/\b\d[\d,.]*\s*(?:UIT|URP|soles|dólares|euros)\b/gi),
  ].map((m) => m[0]);

  const normMatches = [
    ...clean.matchAll(/(?:Art(?:ículo|\.)?\s*\d+[°º]?\s*(?:del\s+Código\s+(?:Civil|Procesal\s+Civil|Penal|Tributario))?)/gi),
    ...clean.matchAll(/(?:Ley\s*(?:N\.?°\s*)?\d{4,5}|D\.?\s*L\.?\s*(?:N\.?°\s*)?\d{3,4}|D\.?\s*S\.?\s*(?:N\.?°\s*)?\d{3}-\d{4}-[A-Z]+)/gi),
  ].map((m) => m[0]);

  const obligations = sentences
    .filter((s) => /(deberá|se obliga|queda obligado|corresponde|plazo de|bajo apercibimiento|penalidad|pagará|pagar[áa]n|responder[áa]|restituir[áa])/i.test(s))
    .slice(0, 6);

  const amounts = uniqueLimit(amountMatches, 8);
  const parties = partyDetails.map(formatParty);

  const structured: StructuredSummary | null = clean
    ? {
        docType: detectDocType(clean, title),
        parties,
        object: detectObject(sentences) ?? objectFromDocType(detectDocType(clean, title)),
        term: detectTerm(sentences),
        amounts,
        keyObligations: obligations.slice(0, 4).map((item) => shorten(stripClauseLabel(item), 180)),
      }
    : null;

  return {
    title,
    wordCount,
    charCount,
    readingMinutes,
    summary: structured ? formatStructuredSummary(structured) : "",
    structured,
    keyPoints: fallbackKeyPoints,
    parties,
    partyDetails,
    dates: uniqueLimit(dateMatches, 8),
    amounts,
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

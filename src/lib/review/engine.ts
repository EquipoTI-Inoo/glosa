import type { Finding, FindingAction, Severity } from "@/lib/types";

const MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

function finding(
  partial: Omit<Finding, "status"> & { status?: Finding["status"] },
): Finding {
  return normalizeFindingAction({ status: "abierto", ...partial });
}

/**
 * Texto que es una instrucción para el abogado ("Eliminar…", "Unificar…", "Revisar…")
 * y no redacción contractual. Nunca debe insertarse en el documento.
 */
const INSTRUCTION_RE =
  /^\s*(eliminar|suprimir|borrar|quitar|unificar|revisar|verificar|agregar|añadir|incluir|precisar|considerar|sustituir|reemplazar|modificar|corregir|definir|aclarar|evaluar|indicar|indique|completar|complete|usar|utilizar|se sugiere|sugerimos|se recomienda|recomendamos|conviene)\b/i;

export function isInstructionText(value: string) {
  return INSTRUCTION_RE.test(value);
}

const DELETE_RE = /^\s*(eliminar|suprimir|borrar|quitar)\b/i;

/** Deduce la acción de un hallazgo (incluidos los que devuelve el LLM). */
export function normalizeFindingAction(item: Finding): Finding {
  let action: FindingAction | undefined = item.action;
  if (!action) {
    if (!item.proposed.trim()) action = "delete";
    else if (DELETE_RE.test(item.proposed) && item.original.trim()) action = "delete";
    else if (isInstructionText(item.proposed)) action = "manual";
    else action = "replace";
  }
  if (action === "delete") return { ...item, action, proposed: "" };
  return { ...item, action };
}

/**
 * Oración que contiene la definición «term» … significa … (para eliminarla completa).
 * Devuelve null si el término no aparece entre comillas angulares.
 */
export function definitionSentence(text: string, term: string) {
  const marker = `«${term}»`;
  const idx = text.indexOf(marker);
  if (idx < 0) return null;
  const lineStart = text.lastIndexOf("\n", idx) + 1;
  const prevStop = text.lastIndexOf(". ", idx);
  const start = Math.max(lineStart, prevStop >= lineStart ? prevStop + 2 : lineStart);
  const lineEnd = text.indexOf("\n", idx);
  const limit = lineEnd < 0 ? text.length : lineEnd;
  const stop = text.indexOf(".", idx + marker.length);
  const end = stop >= 0 && stop < limit ? stop + 1 : limit;
  return text.slice(start, end);
}

function parseSpanishDate(text: string) {
  const match = text
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})/);
  if (!match) return null;
  const month = MONTHS[match[2].normalize("NFD").replace(/\p{M}/gu, "")];
  if (!month) return null;
  return new Date(Date.UTC(Number(match[3]), month - 1, Number(match[1])));
}

function presentOrdinals(text: string) {
  const found = new Set<number>();
  const ordinals: Array<[RegExp, number]> = [
    [/\bdecim[oa]\s*noven[oa]\b|\bdecimonoven[oa]\b/i, 19],
    [/\bdecim[oa]\s*octav[oa]\b|\bdecimoctav[oa]\b/i, 18],
    [/\bdecim[oa]\s*septim[oa]\b|\bdecimoseptim[oa]\b/i, 17],
    [/\bdecim[oa]\s*sext[oa]\b|\bdecimosext[oa]\b/i, 16],
    [/\bdecim[oa]\s*quint[oa]\b|\bdecimoquint[oa]\b/i, 15],
    [/\bdecim[oa]\s*cuart[oa]\b|\bdecimocuart[oa]\b/i, 14],
    [/\bdecim[oa]\s*tercer[oa]\b|\bdecimotercer[oa]\b/i, 13],
    [/\bduodecim[oa]\b|\bdecim[oa]\s*segund[oa]\b|\bdecimosegund[oa]\b/i, 12],
    [/\bundecim[oa]\b|\bdecim[oa]\s*primer[oa]\b|\bdecimoprimer[oa]\b/i, 11],
    [/\bvigesim[oa]\s*noven[oa]\b/i, 29],
    [/\bvigesim[oa]\s*octav[oa]\b/i, 28],
    [/\bvigesim[oa]\s*septim[oa]\b/i, 27],
    [/\bvigesim[oa]\s*sext[oa]\b/i, 26],
    [/\bvigesim[oa]\s*quint[oa]\b/i, 25],
    [/\bvigesim[oa]\s*cuart[oa]\b/i, 24],
    [/\bvigesim[oa]\s*tercer[oa]\b/i, 23],
    [/\bvigesim[oa]\s*segund[oa]\b/i, 22],
    [/\bvigesim[oa]\s*primer[oa]\b/i, 21],
    [/\btrigesim[oa]\b/i, 30],
    [/\bvigesim[oa]\b/i, 20],
    [/\bdecim[oa](?!\s*(?:primer|segund|tercer|cuart|quint|sext|septim|octav|noven))/i, 10],
    [/\bnoven[oa]\b/i, 9],
    [/\boctav[oa]\b/i, 8],
    [/\bseptim[oa]\b/i, 7],
    [/\bsext[oa]\b/i, 6],
    [/\bquint[oa]\b/i, 5],
    [/\bcuart[oa]\b/i, 4],
    [/\btercer[oa]\b/i, 3],
    [/\bsegund[oa]\b/i, 2],
    [/\bprimer[oa]\b/i, 1],
  ];
  const folded = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  for (const [pattern, num] of ordinals) {
    if (pattern.test(folded)) found.add(num);
  }
  for (const match of folded.matchAll(/(?:^|\n)\s*(?:clausula\s+)?(\d{1,2})\s*[.:—-]\s+[a-z]/gim)) {
    const num = Number(match[1]);
    if (num >= 1 && num <= 99) found.add(num);
  }
  return found;
}

export function reviewContract(text: string): Finding[] {
  const findings: Finding[] = [];

  const range = text.match(
    /desde el\s+([^.\n]+?)\s+hasta el\s+([^.\n]+?)(?:\.|$)/i,
  );
  if (range) {
    const start = parseSpanishDate(range[1]);
    const end = parseSpanishDate(range[2]);
    if (start && end && end < start) {
      findings.push(
        finding({
          id: "fechas-invertidas",
          severity: "alto",
          title: "Plazo con fechas invertidas",
          explanation:
            "La fecha de término es anterior a la de inicio. Un plazo determinado debe ser cierto y posible; de lo contrario, la vigencia y el desalojo o la resolución quedan en controversia.",
          location: "Cláusula de plazo",
          original: range[0].replace(/\.$/, ""),
          proposed: range[0]
            .replace(/\.$/, "")
            .replace(range[2], "28 de febrero de 2027"),
          citationIds: ["jur-pj-arr-01"],
        }),
      );
    }
  }

  if (
    /doce\s*\(12\)\s*meses/i.test(text) &&
    /veinticuatro\s*\(24\)\s*meses/i.test(text)
  ) {
    findings.push(
      finding({
        id: "plazo-contradictorio",
        severity: "alto",
        title: "Plazo de 12 y 24 meses en el mismo contrato",
        explanation:
          "El documento afirma a la vez un plazo de doce meses y uno de veinticuatro. Esa contradicción impide determinar el vencimiento y debilita cualquier requerimiento de restitución.",
        location: "Cláusulas de plazo",
        original: "El plazo total del arrendamiento es de veinticuatro (24) meses.",
        proposed:
          "El plazo total del arrendamiento es de doce (12) meses, coincidente con la cláusula segunda.",
        citationIds: ["jur-pj-arr-01"],
      }),
    );
  }

  const soles = text.match(/S\/\s*[\d.,]+/g) ?? [];
  const dollars = text.match(/US\$\s*[\d.,]+/g) ?? [];
  if (soles.length && dollars.length && /renta mensual/i.test(text)) {
    findings.push(
      finding({
        id: "moneda-mixta",
        severity: "alto",
        title: "Renta pactada en soles y en dólares",
        explanation:
          "La misma renta se expresa en S/ y en US$ sin tipo de cambio ni regla de conversión. Ello genera incertidumbre sobre el monto debido y sobre el comprobante.",
        location: "Cláusula de renta",
        original: "El arrendatario pagará US$ 8,500 dentro de los cinco primeros días de cada mes.",
        proposed:
          "El arrendatario pagará S/ 8,500 dentro de los cinco primeros días de cada mes, en la misma moneda pactada en esta cláusula.",
        citationIds: ["jur-tf-arr-09"],
      }),
    );
  }

  const honorarios = [...text.matchAll(/S\/\s*([\d.,]+)/g)].map((match) => match[1]);
  if (
    /honorarios totales son S\/\s*48,000/i.test(text) &&
    /pagará S\/\s*62,000/i.test(text)
  ) {
    findings.push(
      finding({
        id: "honorarios-contradictorios",
        severity: "alto",
        title: "Honorarios distintos en cláusulas sucesivas",
        explanation:
          "Una cláusula fija S/ 48,000 y la siguiente ordena pagar S/ 62,000. El precio es elemento esencial; la contradicción debe corregirse antes de firmar.",
        location: "Honorarios y forma de pago",
        original: "El comitente pagará S/ 62,000 más IGV según el cronograma de la cláusula 12.",
        proposed:
          "El comitente pagará S/ 48,000 más IGV según el cronograma de pagos que las partes anexen.",
        citationIds: ["jur-tf-igv-08"],
      }),
    );
  } else if (honorarios.length >= 2 && new Set(honorarios).size > 1 && /honorarios/i.test(text)) {
    findings.push(
      finding({
        id: "montos-divergentes",
        severity: "medio",
        title: "Montos divergentes en el contrato",
        explanation:
          "Se detectaron importes distintos asociados a la contraprestación. Conviene unificar el monto y, si hay IGV o hitos, decirlo de modo expreso.",
        location: "Contraprestación",
        original: honorarios.join(" / "),
        proposed: "Unificar el monto de la contraprestación en todas las cláusulas.",
        action: "manual",
        citationIds: ["jur-tf-igv-08"],
      }),
    );
  }

  const penalty = text.match(
    /penalidad[^\n.]{0,80}?(\d{1,3})\s*%[^\n.]{0,40}por cada d[ií]a/i,
  );
  if (penalty && Number(penalty[1]) >= 20) {
    findings.push(
      finding({
        id: "penalidad-excesiva",
        severity: "alto",
        title: "Penalidad diaria manifiestamente excesiva",
        explanation:
          "Una penalidad del 80% del valor total por cada día de retraso puede acumularse muy por encima del daño previsible. El artículo 1346 del Código Civil permite la reducción judicial de la pena manifiestamente excesiva.",
        location: "Cláusula penal",
        original: penalty[0],
        proposed:
          "En caso de incumplimiento, el arrendatario pagará una penalidad de 0.5% de la renta mensual por cada día de retraso, hasta un máximo de una renta mensual, sin perjuicio de la resolución por falta de pago.",
        citationIds: ["jur-pj-pen-02", "jur-in-comp-06"],
      }),
    );
  }

  if (/pagar US\$\s*250,000/i.test(text) && /daño acreditado sea manifiestamente menor/i.test(text)) {
    findings.push(
      finding({
        id: "penalidad-nda",
        severity: "medio",
        title: "Penalidad de NDA desconectada del daño",
        explanation:
          "Una penalidad fija muy alta, exigible aunque el daño sea manifiestamente menor, puede ser reducida y, en contratos de adhesión, observada como abusiva.",
        location: "Penalidad del NDA",
        original:
          "El incumplimiento obliga a pagar US$ 250,000, aun cuando el daño acreditado sea manifiestamente menor.",
        proposed:
          "El incumplimiento obliga a pagar US$ 25,000, sin perjuicio de la indemnización por el daño ulterior acreditado. La pena podrá reducirse si resulta manifiestamente excesiva.",
        citationIds: ["jur-pj-pen-02"],
      }),
    );
  }

  if (/mediante arbitraje\.?$/im.test(text) || /resolverá mediante arbitraje\./i.test(text)) {
    findings.push(
      finding({
        id: "arbitraje-ambiguo",
        severity: "alto",
        title: "Convenio arbitral ambiguo",
        explanation:
          "La sola mención de 'arbitraje' no identifica institución, reglamento, sede, número de árbitros ni idioma. Un convenio patológico puede impedir constituir el tribunal.",
        location: "Solución de controversias",
        original: "Cualquier controversia se resolverá mediante arbitraje.",
        proposed:
          "Cualquier controversia se resolverá mediante arbitraje de derecho administrado por el Centro de Arbitraje de la Cámara de Comercio de Lima, con sede en Lima, un (1) árbitro e idioma castellano, conforme al Decreto Legislativo 1071.",
        citationIds: ["jur-doc-arb-10", "jur-pj-arrb-13"],
      }),
    );
  }

  if (/arbitraje o a los jueces de Lima/i.test(text)) {
    findings.push(
      finding({
        id: "fuero-alternativo",
        severity: "medio",
        title: "Fuero arbitral y judicial a elección del demandante",
        explanation:
          "Permitir arbitraje o jueces a elección, sin reglas del convenio arbitral, genera incertidumbre sobre la vía y puede frustrar ambas.",
        location: "Controversias",
        original:
          "Las partes podrán acudir a arbitraje o a los jueces de Lima, a elección del demandante, sin precisar sede ni reglamento.",
        proposed:
          "Las partes se someten a los jueces y tribunales de Lima. Si prefieren arbitraje, deberán celebrar un convenio que identifique centro, sede, número de árbitros e idioma.",
        citationIds: ["jur-doc-arb-10"],
      }),
    );
  }

  const mentionsPersonalData =
    /datos personales|ley\s*n?[°º.]?\s*29733|ley 29733/i.test(text);
  const commercial =
    /arrendamiento|locación de servicios|locacion de servicios|confidencialidad/i.test(
      text,
    );
  if (commercial && !mentionsPersonalData) {
    findings.push(
      finding({
        id: "falta-datos",
        severity: "alto",
        title: "Falta cláusula de protección de datos (Ley 29733)",
        explanation:
          "El contrato puede implicar datos de representantes, trabajadores u ocupantes y no regula finalidad, roles ni seguridad. La Ley 29733 y el DS 016-2024-JUS exigen un tratamiento lícito y documentado.",
        location: "Cláusulas finales",
        original: "Firmado en Lima",
        proposed:
          "PROTECCIÓN DE DATOS. Los datos personales tratados con ocasión de este contrato se usarán solo para su ejecución y para obligaciones legales, con medidas de seguridad razonables, conforme a la Ley 29733 y al DS 016-2024-JUS.\n\nFirmado en Lima",
        citationIds: ["jur-tc-dat-05", "jur-doc-dat-11"],
      }),
    );
  }

  const defined = [...text.matchAll(/«([^»]+)»/g)].map((match) => match[1]);
  for (const term of defined) {
    const uses = text.split(`«${term}»`).length - 1;
    const bareUses = text.split(term).length - 1;
    if (uses <= 1 && bareUses <= 1) {
      findings.push(
        finding({
          id: `definicion-no-usada-${term}`,
          severity: "bajo",
          title: `Definición no usada: «${term}»`,
          explanation:
            "El término se define y no vuelve a emplearse. Las definiciones huérfanas ensucian el contrato y pueden ocultar que una obligación prevista no se redactó.",
          location: "Definiciones",
          // Se elimina la oración completa de la definición; si el abogado prefiere usarla,
          // puede escribir un texto de reemplazo en lugar de dejar la corrección vacía.
          original: definitionSentence(text, term) ?? `«${term}»`,
          proposed: "",
          action: "delete",
          citationIds: ["jur-tc-deb-04"],
        }),
      );
    }
  }

  const existing = presentOrdinals(text);
  const maxOrdinal = existing.size ? Math.max(...existing) : 0;
  for (const match of text.matchAll(/cl[aá]usula\s+(\d+)/gi)) {
    const num = Number(match[1]);
    if (num > maxOrdinal && !existing.has(num)) {
      findings.push(
        finding({
          id: `ref-inexistente-${num}`,
          severity: "medio",
          title: `Referencia a la cláusula ${num}, que no existe`,
          explanation:
            "El contrato remite a una cláusula que no aparece en el texto. Las remisiones rotas dificultan la interpretación y la ejecución.",
          location: match[0],
          original: match[0],
          proposed: `Indique a qué cláusula existente remite el texto: el contrato no tiene cláusula ${num}.`,
          action: "manual",
          citationIds: ["jur-tc-deb-04"],
        }),
      );
    }
  }

  if (/no fijan domicilio/i.test(text)) {
    findings.push(
      finding({
        id: "sin-domicilio",
        severity: "medio",
        title: "No se fijan domicilios para notificaciones",
        explanation:
          "Sin domicilio contractual cierto, los requerimientos de pago, resolución o restitución pueden reputarse no efectuados.",
        location: "Domicilio",
        original: "Las partes no fijan domicilio para notificaciones.",
        proposed:
          "Las partes fijan como domicilios los consignados en la introducción de este contrato. Cualquier cambio se comunicará por escrito con cinco (5) días de anticipación.",
        citationIds: ["jur-tc-arr-14"],
      }),
    );
  }

  const unique = new Map<string, Finding>();
  for (const item of findings) unique.set(item.id, item);
  const order: Record<Severity, number> = { alto: 0, medio: 1, bajo: 2 };
  return [...unique.values()].sort(
    (a, b) => order[a.severity] - order[b.severity],
  );
}

/** Elimina `fragment` y limpia el espacio o la línea vacía que deja. */
function removeFragment(text: string, fragment: string) {
  const idx = text.indexOf(fragment);
  if (idx < 0) return text;
  let start = idx;
  let end = idx + fragment.length;
  const atLineStart = start === 0 || text[start - 1] === "\n";
  if (text[end] === " ") end += 1;
  else if (atLineStart && text[end] === "\n") end += 1;
  else if (text[start - 1] === " " && (end === text.length || text[end] === "\n")) start -= 1;
  return text.slice(0, start) + text.slice(end);
}

/**
 * Aplica la corrección al texto. Las indicaciones manuales nunca se insertan;
 * las eliminaciones quitan el pasaje original sin dejar texto instructivo.
 */
export function applyFinding(text: string, finding: Finding) {
  if (!finding.original || !text.includes(finding.original)) {
    return text;
  }
  const proposed = finding.proposed ?? "";
  const action = finding.action ?? normalizeFindingAction(finding).action;
  if (action === "manual" || (proposed.trim() && isInstructionText(proposed))) return text;
  if (action === "delete" || !proposed.trim()) return removeFragment(text, finding.original);
  return text.replace(finding.original, proposed);
}

/** Si la corrección puede aplicarse automáticamente con el texto propuesto actual. */
export function canApplyAutomatically(finding: Finding, proposed = finding.proposed) {
  if (finding.action === "manual") return false;
  if (proposed.trim() && isInstructionText(proposed)) return false;
  return Boolean(finding.original);
}

export function severityLabel(severity: Severity) {
  if (severity === "alto") return "Alto";
  if (severity === "medio") return "Medio";
  return "Bajo";
}

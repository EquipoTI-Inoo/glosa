import { brand } from "@/lib/brand";
import { citationsFromIds } from "@/lib/citations";
import { getSampleContract } from "@/lib/data/sample-contracts";
import { templates } from "@/lib/data/templates";
import { reviewContract } from "@/lib/review/engine";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import type { AgentStep, AttachmentMeta } from "@/lib/types";
import type { AgentPlan, AgentRequest, AgentResult } from "@/lib/llm/types";

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function detectIntent(message: string) {
  const text = fold(message);
  if (/(revis|incongruen|redline|analiz).*(contrat|document)|revisar contrato/.test(text)) {
    return "review" as const;
  }
  if (/(redact|clausul|contrato de|plantilla)/.test(text)) return "draft" as const;
  if (/(jurispruden|precedent|casacion|sentencia|doctrina|indecopi|tribunal)/.test(text)) {
    return "search" as const;
  }
  if (/(resum|expediente|sintesis)/.test(text)) return "summarize" as const;
  return "general" as const;
}

function stepsFor(intent: ReturnType<typeof detectIntent>): AgentStep[] {
  const base: Record<typeof intent, AgentStep[]> = {
    review: [
      { id: "plan", title: "Planificación", detail: "Identificar tipo de contrato y riesgos a revisar.", status: "pendiente" },
      { id: "read", title: "Lectura del documento", detail: "Extraer cláusulas, montos, plazos y remisiones.", status: "pendiente" },
      { id: "sources", title: "Consulta de fuentes", detail: "Cruzar hallazgos con el corpus de demostración.", status: "pendiente" },
      { id: "analysis", title: "Análisis", detail: "Clasificar incongruencias por severidad.", status: "pendiente" },
      { id: "draft", title: "Borrador", detail: "Proponer redline y dejar la decisión al abogado.", status: "pendiente" },
    ],
    draft: [
      { id: "plan", title: "Planificación", detail: "Elegir plantilla y variables mínimas.", status: "pendiente" },
      { id: "sources", title: "Consulta de fuentes", detail: "Revisar base legal y cláusulas opcionales.", status: "pendiente" },
      { id: "draft", title: "Borrador", detail: "Armar una primera versión editable.", status: "pendiente" },
    ],
    search: [
      { id: "plan", title: "Planificación", detail: "Traducir la consulta a materia y entidad.", status: "pendiente" },
      { id: "sources", title: "Consulta de fuentes", detail: "Buscar en el corpus de jurisprudencia y doctrina.", status: "pendiente" },
      { id: "analysis", title: "Análisis", detail: "Seleccionar fichas con extracto verificable.", status: "pendiente" },
    ],
    summarize: [
      { id: "plan", title: "Planificación", detail: "Delimitar hechos, pretensiones y riesgos.", status: "pendiente" },
      { id: "read", title: "Lectura del expediente", detail: "Leer adjuntos y notas del caso.", status: "pendiente" },
      { id: "draft", title: "Borrador", detail: "Redactar un resumen para revisión interna.", status: "pendiente" },
    ],
    general: [
      { id: "plan", title: "Planificación", detail: "Interpretar el encargo del estudio.", status: "pendiente" },
      { id: "sources", title: "Consulta de fuentes", detail: "Recuperar normas y fichas pertinentes.", status: "pendiente" },
      { id: "draft", title: "Borrador", detail: "Responder con citas verificables.", status: "pendiente" },
    ],
  };
  return base[intent];
}

export function planAgent(request: AgentRequest): AgentPlan {
  const intent = detectIntent(request.message);
  const needsApproval = intent === "review" || intent === "summarize" || intent === "draft";
  return { needsApproval, plan: stepsFor(intent) };
}

function documentText(attachments: AttachmentMeta[] | undefined, message: string) {
  if (attachments?.length) return attachments.map((item) => item.text).join("\n\n");
  if (/arrendamiento|miraflores/i.test(message)) {
    return getSampleContract("sample-arrendamiento")?.text ?? "";
  }
  if (/locación|locacion|erp/i.test(message)) {
    return getSampleContract("sample-locacion")?.text ?? "";
  }
  if (/nda|confidencial/i.test(message)) {
    return getSampleContract("sample-nda")?.text ?? "";
  }
  return getSampleContract("sample-arrendamiento")?.text ?? "";
}

function markDone(steps: AgentStep[]): AgentStep[] {
  return steps.map((step) => ({ ...step, status: "hecho" }));
}

export function runMockAgent(request: AgentRequest): AgentResult {
  const intent = detectIntent(request.message);
  const steps = markDone(stepsFor(intent));

  if (intent === "review") {
    const text = documentText(request.attachments, request.message);
    const findings = reviewContract(text);
    const citationIds = [...new Set(findings.flatMap((item) => item.citationIds))];
    const citations = citationsFromIds(citationIds);
    const lines = findings.map((item, index) => {
      const cites = item.citationIds
        .map((id) => citations.findIndex((citation) => citation.sourceId === id) + 1)
        .filter((n) => n > 0)
        .map((n) => `[${n}]`)
        .join("");
      return `${index + 1}. **${item.severity.toUpperCase()} — ${item.title}.** ${item.explanation} ${cites}`;
    });
    return {
      provider: "mock",
      steps,
      citations,
      content: [
        "Revisé el contrato con el motor de incongruencias del MVP y crucé cada hallazgo con el corpus de demostración.",
        "",
        findings.length
          ? `Encontré **${findings.length} hallazgos**. Los de severidad alta deben resolverse antes de circular el documento.`
          : "No detecté incongruencias típicas en el texto revisado.",
        "",
        ...lines,
        "",
        "Puede abrir el Revisor para aplicar o descartar cada corrección con diff visual. " + brand.disclaimer,
      ].join("\n"),
    };
  }

  if (intent === "search") {
    const adapter = getLegalSourceAdapter();
    const { hits, terms } = adapter.rank({
      query: request.query ?? request.message,
      sourceNames: request.sourceNames ?? null,
      limit: 4,
    });
    const citations = citationsFromIds(hits.map((item) => item.id));
    const retrieval = { terms, matched: hits.length, corpus: "demo" as const };
    if (!hits.length) {
      return {
        provider: "mock",
        steps,
        citations: [],
        retrieval,
        content: [
          `No encontré una ficha indexada en el corpus de demostración para ${terms.length ? `«${terms.join(" ")}»` : "esta consulta"}.`,
          "",
          "Pruebe con otros términos (materia, número de artículo o entidad) en /jurisprudencia o revise las entidades disponibles en /fuentes.",
          "",
          brand.demoNotice,
        ].join("\n"),
      };
    }
    return {
      provider: "mock",
      steps,
      citations,
      retrieval,
      content: [
        "Estas fichas del corpus de demostración son las más cercanas a su consulta. Cada una puede abrirse para ver el extracto.",
        "",
        ...hits.map(
          (item, index) =>
            `[${index + 1}] **${item.title}** (Demo · ${item.sourceName}, ${item.caseNumber}). ${item.sumilla}`,
        ),
        "",
        "Puede ampliar la búsqueda con filtros en /jurisprudencia. " + brand.demoNotice,
      ].join("\n"),
    };
  }

  if (intent === "draft") {
    const text = fold(request.message);
    const template =
      templates.find((item) => text.includes(fold(item.name.split(" ")[0]))) ??
      templates.find((item) => text.includes("nda") && item.id === "nda") ??
      templates.find((item) => text.includes("arrend") && item.id === "arrendamiento-comercial") ??
      templates.find((item) => text.includes("trabaj") && item.id === "trabajo-modalidad") ??
      templates[0];
    const citations = citationsFromIds(
      template.id === "arrendamiento-comercial"
        ? ["jur-pj-arr-01", "jur-doc-arb-10"]
        : template.id === "nda"
          ? ["jur-doc-dat-11"]
          : template.id === "trabajo-modalidad"
            ? ["jur-doc-lab-12"]
            : ["jur-pj-loc-03", "jur-tf-igv-08"],
    );
    return {
      provider: "mock",
      steps,
      citations,
      content: [
        `Puedo partir de la plantilla **${template.name}**. ${template.summary}`,
        "",
        `Base legal de referencia: ${template.legalBasis} [1]`,
        "",
        "Le sugiero abrir el Redactor, completar partes, RUC/DNI, plazo, monto y jurisdicción, y activar las cláusulas de protección de datos o arbitraje CCL según el caso.",
        "",
        "Si me indica las variables aquí, preparo un primer borrador para que el asociado lo revise. " +
          brand.disclaimer,
      ].join("\n"),
    };
  }

  if (intent === "summarize") {
    const text = documentText(request.attachments, request.message);
    const excerpt = text.slice(0, 700).trim();
    const citations = citationsFromIds(["jur-tc-deb-04"]);
    return {
      provider: "mock",
      steps,
      citations,
      content: [
        "Resumen interno del expediente o documento adjunto:",
        "",
        excerpt || "No hay adjunto. Puedo resumir el caso activo si carga el expediente.",
        "",
        "Puntos para el asociado: identificar partes, obligaciones esenciales, plazos y cualquier remisión rota antes de circular un escrito o un redline. [1]",
        "",
        brand.disclaimer,
      ].join("\n"),
    };
  }

  const adapter = getLegalSourceAdapter();
  const { hits, terms } = adapter.rank({
    query: request.query ?? request.message,
    sourceNames: request.sourceNames ?? null,
    limit: 3,
  });
  const citations = citationsFromIds(hits.map((item) => item.id));
  return {
    provider: "mock",
    steps,
    citations,
    retrieval: { terms, matched: hits.length, corpus: "demo" },
    content: [
      "Puedo revisar un contrato (/revisor), redactar una cláusula (/redactor), buscar jurisprudencia (/jurisprudencia) o resumir un expediente.",
      "",
      citations.length
        ? "Sobre su consulta, estas fuentes del corpus de demostración son el punto de partida:"
        : "No encontré una fuente indexada en el corpus de demostración para esta consulta. Puede ampliar la búsqueda en /jurisprudencia o revisar las entidades de /fuentes.",
      "",
      ...citations.map(
        (citation, index) => `[${index + 1}] **${citation.title}.** ${citation.excerpt}`,
      ),
      "",
      brand.disclaimer,
    ].join("\n"),
  };
}

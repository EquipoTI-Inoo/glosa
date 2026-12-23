import { describe, expect, it } from "vitest";
import {
  computeJurisprudenceFacets,
  parseBooleanQuery,
  searchJurisprudence,
} from "../src/lib/search/jurisprudence";
import { analyzeDocument, compareDocuments, sampleAssistantDocs } from "../src/lib/modules/doc-assistant";
import { formatBibliographicCite, libraryWorks, searchInsideWork } from "../src/lib/modules/library";
import { computeJurisprudenceAnalytics } from "../src/lib/modules/analytics";
import { convertCurrencyOrUnit, searchDictionary, translateLegalText } from "../src/lib/modules/tools";
import { buildAgendaEvents, generateIcsCalendar } from "../src/lib/modules/agenda";
import { jurisprudence } from "../src/lib/data/jurisprudence";

describe("Buscador jurídico avanzado y facetas", () => {
  it("soporta frase exacta, OR y NOT", () => {
    const groups = parseBooleanQuery('"clausula penal" OR desalojo NOT laboral');
    expect(groups).toHaveLength(2);
    expect(groups[0].must).toContain("clausula penal");
    expect(groups[1].mustNot).toContain("laboral");

    const results = searchJurisprudence({ query: '"cláusula penal" NOT laboral' });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.materia !== "Laboral")).toBe(true);
  });

  it("filtra por tipo de documento y sentido del fallo y calcula facetas", () => {
    const forms = searchJurisprudence({ docType: "Formulario" });
    expect(forms.length).toBeGreaterThanOrEqual(2);

    const facets = computeJurisprudenceFacets(jurisprudence);
    expect(facets.docTypes.some((b) => b.value === "Legislación")).toBe(true);
    expect(facets.outcomes.some((b) => b.value === "Fundado")).toBe(true);
  });
});

describe("Asistente documental", () => {
  it("resume y extrae partes, montos, fechas y normas", () => {
    const result = analyzeDocument(sampleAssistantDocs[0].text, sampleAssistantDocs[0].title);
    expect(result.wordCount).toBeGreaterThan(50);
    expect(result.parties.length).toBeGreaterThan(0);
    expect(result.amounts.some((a) => a.includes("4,800"))).toBe(true);
    expect(result.norms.some((n) => n.includes("29733"))).toBe(true);
    expect(result.obligations.length).toBeGreaterThan(0);
  });

  it("compara dos versiones de un contrato y calcula diferencias", () => {
    const diff = compareDocuments(sampleAssistantDocs[0].text, sampleAssistantDocs[1].text);
    expect(diff.addedCount).toBeGreaterThan(0);
    expect(diff.removedCount).toBeGreaterThan(0);
    expect(diff.equalCount).toBeGreaterThan(0);
    expect(diff.similarityPct).toBeGreaterThan(0);
    expect(diff.similarityPct).toBeLessThan(100);
  });
});

describe("Biblioteca virtual", () => {
  it("busca dentro de una obra y formatea citas APA / ISO 690 / Jurídico", () => {
    const matches = searchInsideWork(libraryWorks[0], "1346");
    expect(matches.length).toBeGreaterThan(0);
    expect(formatBibliographicCite(libraryWorks[0], "apa")).toContain("(2025)");
    expect(formatBibliographicCite(libraryWorks[0], "iso690")).toContain("ISBN");
  });
});

describe("Analytics jurisprudencial", () => {
  it("calcula tasas de fallo, tendencias anuales y conteo por órgano", () => {
    const summary = computeJurisprudenceAnalytics(jurisprudence);
    expect(summary.total).toBe(jurisprudence.length);
    expect(summary.judicialCount).toBeGreaterThan(0);
    expect(summary.yearly.length).toBeGreaterThan(0);
    expect(summary.byEntity.length).toBeGreaterThan(0);
  });
});

describe("Herramientas jurídicas", () => {
  it("busca en el diccionario, traduce cláusulas y convierte UIT a PEN/USD", () => {
    expect(searchDictionary("caducidad").length).toBeGreaterThan(0);

    const tr = translateLegalText("El incumplimiento activa la cláusula penal.", "es-en");
    expect(tr.translated.toLowerCase()).toContain("liquidated damages clause");
    expect(tr.matchedTerms.length).toBeGreaterThanOrEqual(2);

    const pen = convertCurrencyOrUnit(2, "UIT", "PEN");
    expect(pen).toBe(10700);
  });
});

describe("Agenda y exportación ICS", () => {
  it("consolida eventos y genera archivo VCALENDAR válido", () => {
    const events = buildAgendaEvents([], [], [
      {
        id: "ev-1",
        kind: "audiencia",
        title: "Audiencia de pruebas",
        date: "2026-12-28",
        matterId: "mat-1",
        detail: "Juzgado Civil",
      },
    ]);
    expect(events).toHaveLength(1);
    const ics = generateIcsCalendar(events);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:[AUDIENCIA] Audiencia de pruebas");
    expect(ics).toContain("END:VCALENDAR");
  });
});

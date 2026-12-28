import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { templates } from "../src/lib/data/templates";
import { defaultValues } from "../src/lib/contracts/render";
import { unsafeDraftReasons, validateTemplate } from "../src/lib/contracts/validate";
import { createSendGuard } from "../src/lib/chat/send-guard";
import { parseMarkdown } from "../src/lib/markdown/parse";
import { analyzeDocument, sampleAssistantDocs } from "../src/lib/modules/doc-assistant";
import { applyFinding, reviewContract } from "../src/lib/review/engine";
import { rankRecords } from "../src/lib/search/relevance";
import { jurisprudence } from "../src/lib/data/jurisprudence";

describe("redactor", () => {
  it("rechaza razón social vacía, RUC inválido, plazo negativo y honorarios en cero", () => {
    const template = templates.find((item) => item.id === "locacion-servicios")!;
    const values: Record<string, string> = { ...defaultValues(template), comitente_nombre: "", comitente_ruc: "abc" };
    const plazo = template.variables.find((item) => /plazo/i.test(item.label));
    const honorarios = template.variables.find((item) => item.type === "currency");
    if (plazo) values[plazo.id] = "-3";
    if (honorarios) values[honorarios.id] = "0";
    const errors = validateTemplate(template, values);
    expect(errors.comitente_nombre).toMatch(/obligatorio/i);
    expect(errors.comitente_ruc).toMatch(/11 dígitos/);
    if (plazo) expect(errors[plazo.id]).toMatch(/mayor que cero/);
    if (honorarios) expect(errors[honorarios.id]).toMatch(/mayor que cero/);
  });

  it("detecta marcadores, montos en cero y plazos negativos en el borrador", () => {
    const reasons = unsafeDraftReasons("Entre [Comitente — razón social], RUC abc, plazo -3 meses y honorarios S/ 0.");
    expect(reasons.length).toBeGreaterThanOrEqual(3);
  });
});

describe("asistente documental", () => {
  it("no trata fragmentos de cláusulas como partes y estima 0 min sin texto", () => {
    const empty = analyzeDocument("", "Vacío");
    expect(empty.readingMinutes).toBe(0);
    expect(empty.summary).toBe("");
    const sample = analyzeDocument(sampleAssistantDocs[0].text, sampleAssistantDocs[0].title);
    expect(sample.parties.join(" ")).not.toMatch(/penalidad diaria|limita su responsabilidad/i);
    expect(sample.structured).not.toBeNull();
    expect(sample.summary).toMatch(/Partes:/);
  });
});

describe("revisor", () => {
  it("elimina la definición no usada en lugar de insertar la instrucción", () => {
    const text = [
      "PRIMERA. DEFINICIONES",
      "«Servicios» significa las prestaciones descritas en el anexo.",
      "«Información Confidencial» significa la información reservada.",
      "",
      "SEGUNDA. OBJETO",
      "El locador prestará los Servicios pactados.",
    ].join("\n");
    const findings = reviewContract(text);
    const unused = findings.find((item) => /definici/i.test(item.title) && /Información Confidencial|Confidencial/i.test(item.original + item.title));
    expect(unused).toBeTruthy();
    const next = applyFinding(text, unused!);
    expect(next).not.toContain("Eliminar la definición");
    expect(next).not.toContain("«Información Confidencial»");
    expect(next).toContain("«Servicios»");
  });
});

describe("chat", () => {
  it("renderiza markdown y enlaza rutas internas", () => {
    const blocks = parseMarkdown("Texto **importante** y revisa /fuentes.\n\n- uno\n- dos");
    const flat = JSON.stringify(blocks);
    expect(flat).toContain("strong");
    expect(flat).toContain("/fuentes");
    expect(flat).toContain("list");
  });

  it("bloquea un segundo envío mientras el primero sigue en curso", () => {
    const guard = createSendGuard();
    expect(guard.tryAcquire("Buscar jurisprudencia", 1000)).toBe(true);
    expect(guard.tryAcquire("Buscar jurisprudencia", 1001)).toBe(false);
    guard.release();
    expect(guard.tryAcquire("Buscar jurisprudencia", 1100)).toBe(false);
    expect(guard.tryAcquire("Otra consulta", 1200)).toBe(true);
  });

  it("recupera fuentes relevantes para una pregunta en lenguaje natural", () => {
    const ranked = rankRecords(jurisprudence, "¿Qué dice la jurisprudencia sobre la penalidad excesiva?", 5);
    expect(ranked.length).toBeGreaterThan(0);
  });
});

describe("not-found", () => {
  it("existe una página 404 en español con enlaces a inicio", () => {
    const source = readFileSync(path.join(process.cwd(), "src/app/not-found.tsx"), "utf8");
    expect(source).toContain("No encontramos esta página");
    expect(source).toContain('href="/inicio"');
    expect(source).toContain('href="/"');
  });
});

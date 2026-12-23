import { describe, expect, it } from "vitest";
import { features, isHiddenModule } from "../src/lib/features";
import { matters } from "../src/lib/data/matters";
import { seedCaseItems } from "../src/lib/data/case-items";
import { jsonToDocx } from "../src/lib/docx/export";
import { countWords, textToHtml } from "../src/lib/editor/html";

describe("configuración y casos", () => {
  it("oculta due diligence, playbook y horas", () => {
    expect(features.dueDiligence).toBe(false);
    expect(features.playbook).toBe(false);
    expect(features.timesheet).toBe(false);
    expect(isHiddenModule("/due-diligence")).toBe(true);
    expect(isHiddenModule("/playbook")).toBe(true);
    expect(isHiddenModule("/horas")).toBe(true);
    expect(isHiddenModule("/redactor")).toBe(false);
  });

  it("carga cinco casos demo con contenido", () => {
    expect(matters).toHaveLength(5);
    expect(seedCaseItems.some((item) => item.kind === "escrito")).toBe(true);
    expect(new Set(seedCaseItems.map((item) => item.caseId)).size).toBeGreaterThanOrEqual(3);
  });

  it("conserva citas en el html del editor y cuenta palabras", () => {
    expect(textToHtml("La penalidad es excesiva [1].")).toContain("data-citation");
    expect(countWords("El plazo está invertido")).toBe(4);
  });

  it("exporta un documento con formato a docx", async () => {
    const buffer = await jsonToDocx("Contrato", {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "justify" },
          content: [{ type: "text", text: "Cláusula primera", marks: [{ type: "bold" }] }],
        },
      ],
    });
    expect(buffer.byteLength).toBeGreaterThan(1000);
  });
});

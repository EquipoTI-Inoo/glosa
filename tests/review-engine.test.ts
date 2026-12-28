import { describe, expect, it } from "vitest";
import { sampleContracts } from "../src/lib/data/sample-contracts";
import { applyFinding, reviewContract } from "../src/lib/review/engine";

describe("reviewContract", () => {
  it("detecta las incongruencias del arrendamiento de ejemplo", () => {
    const findings = reviewContract(sampleContracts[0].text);
    const ids = findings.map((item) => item.id);
    expect(ids).toContain("fechas-invertidas");
    expect(ids).toContain("plazo-contradictorio");
    expect(ids).toContain("moneda-mixta");
    expect(ids).toContain("penalidad-excesiva");
    expect(ids).toContain("arbitraje-ambiguo");
    expect(ids).toContain("falta-datos");
    expect(findings.some((item) => item.severity === "alto")).toBe(true);
  });

  it("detecta honorarios contradictorios y remisión rota en la locación", () => {
    const findings = reviewContract(sampleContracts[1].text);
    const ids = findings.map((item) => item.id);
    expect(ids).toContain("honorarios-contradictorios");
    expect(ids.some((id) => id.startsWith("ref-inexistente-"))).toBe(true);
  });

  it("aplica una corrección sobre el texto original", () => {
    const findings = reviewContract(sampleContracts[0].text);
    const penalty = findings.find((item) => item.id === "penalidad-excesiva");
    expect(penalty).toBeTruthy();
    const next = applyFinding(sampleContracts[0].text, penalty!);
    expect(next).toContain("0.5% de la renta mensual");
    expect(next).not.toContain("80% del valor total del contrato por cada día");
  });

  it("aplica el texto editado inline por el abogado", () => {
    const findings = reviewContract(sampleContracts[0].text);
    const penalty = findings.find((item) => item.id === "penalidad-excesiva");
    expect(penalty).toBeTruthy();
    const edited = {
      ...penalty!,
      proposed: "La penalidad diaria queda limitada a 0.25% de la renta mensual, con tope de media renta.",
    };
    const next = applyFinding(sampleContracts[0].text, edited);
    expect(next).toContain("0.25% de la renta mensual");
    expect(next).not.toContain("0.5% de la renta mensual");
  });
});

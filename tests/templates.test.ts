import { describe, expect, it } from "vitest";
import { templates } from "../src/lib/data/templates";
import { defaultClauses, defaultValues, renderContract } from "../src/lib/contracts/render";

describe("renderContract", () => {
  it("sustituye variables y cláusulas de la locación de servicios", () => {
    const template = templates.find((item) => item.id === "locacion-servicios")!;
    const text = renderContract(template, defaultValues(template), defaultClauses(template));
    expect(text).toContain("Corporación Pacífico Andino S.A.C.");
    expect(text).toContain("S/ 48,000.00");
    expect(text).toContain("Ley 29733");
    expect(text).not.toContain("{{");
  });

  it("omite una cláusula opcional desactivada", () => {
    const template = templates.find((item) => item.id === "nda")!;
    const text = renderContract(template, defaultValues(template), []);
    expect(text).not.toContain("No solicitación de personal clave");
  });
});

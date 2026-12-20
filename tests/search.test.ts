import { describe, expect, it } from "vitest";
import { searchJurisprudence } from "../src/lib/search/jurisprudence";

describe("searchJurisprudence", () => {
  it("filtra por entidad y encuentra penalidad sin tildes", () => {
    const results = searchJurisprudence({
      query: "penalidad excesiva",
      entity: "Corte Suprema / PJ",
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((item) => item.entity === "Corte Suprema / PJ")).toBe(true);
    expect(results.some((item) => item.id === "jur-pj-pen-02")).toBe(true);
  });

  it("filtra doctrina de protección de datos", () => {
    const results = searchJurisprudence({
      query: "29733",
      entity: "Doctrina",
    });
    expect(results.some((item) => item.id === "jur-doc-dat-11")).toBe(true);
  });
});

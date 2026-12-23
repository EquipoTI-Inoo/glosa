import { describe, expect, it } from "vitest";
import names from "../src/data/juztina-fuentes.json";
import { classifySource, legalSources, MOST_SEARCHED, searchSources, sourceLetter } from "../src/lib/sources/catalog";
import { getLegalSourceAdapter } from "../src/lib/sources/adapter";

describe("catálogo de fuentes", () => {
  it("conserva las 2,295 entidades del directorio", () => {
    expect(names).toHaveLength(2295);
    expect(new Set(names).size).toBe(2295);
    expect(legalSources).toHaveLength(2295);
    expect(legalSources.map((source) => source.name)).toEqual(names);
  });

  it("deriva categoría y letra de forma determinista", () => {
    expect(classifySource("Congreso de la República")).toBe("Poder Legislativo");
    expect(classifySource("Tribunal Constitucional")).toBe("Tribunal Constitucional");
    expect(classifySource("Corte Suprema de Justicia de la República")).toBe("Poder Judicial");
    expect(classifySource("Tribunal Fiscal")).toBe("Tribunal administrativo");
    expect(classifySource("Municipalidad Provincial de Arequipa")).toBe("Municipalidad provincial");
    expect(classifySource("Universidad Nacional Mayor de San Marcos")).toBe("Universidad");
    expect(sourceLetter("Áncash")).toBe("A");
    expect(legalSources.every((source) => source.letter >= "A" && source.letter <= "Z")).toBe(true);
  });

  it("encuentra entidades por sigla sin cambiar el nombre del catálogo", () => {
    const sunat = searchSources("sunat", "Todas", "Todas");
    expect(sunat).toHaveLength(1);
    expect(sunat[0]?.name).toBe("Superintendencia Nacional de Aduanas y de Administración Tributaria");
    const indecopi = searchSources("indecopi", "Todas", "Todas");
    expect(indecopi[0]?.name).toContain("Instituto Nacional de Defensa de la Competencia");
  });

  it("resuelve las fuentes más buscadas contra el catálogo", () => {
    const catalog = new Set(legalSources.map((source) => source.name));
    expect(MOST_SEARCHED.every((item) => catalog.has(item.name))).toBe(true);
  });

  it("filtra el corpus demo por la fuente elegida y lo marca como demostración", () => {
    const hits = getLegalSourceAdapter().search({
      query: "penalidad",
      sourceNames: ["Tribunal Constitucional"],
    });
    expect(hits.every((hit) => hit.demo && hit.sourceName === "Tribunal Constitucional")).toBe(true);
    const none = getLegalSourceAdapter().search({
      sourceNames: ["Municipalidad de Ate"],
    });
    expect(none).toHaveLength(0);
  });
});

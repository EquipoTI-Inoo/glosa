import { describe, expect, it } from "vitest";
import {
  fold,
  matchesBooleanQuery,
  parseBooleanQuery,
  searchJurisprudence,
} from "../src/lib/search/jurisprudence";

describe("parseBooleanQuery en español", () => {
  it.each([
    ['"cláusula penal" Y desalojo', '"cláusula penal" AND desalojo'],
    ['desalojo O arrendamiento', "desalojo OR arrendamiento"],
    ['contrato NO laboral', "contrato NOT laboral"],
    ['"cláusula penal" O desalojo NO laboral', '"cláusula penal" OR desalojo NOT laboral'],
    ['contrato NO "despido arbitrario"', 'contrato NOT "despido arbitrario"'],
  ])("interpreta %s igual que %s", (spanish, english) => {
    expect(parseBooleanQuery(spanish)).toEqual(parseBooleanQuery(english));
  });

  it("separa términos obligatorios, alternativas y exclusiones", () => {
    expect(parseBooleanQuery('"cláusula penal" Y contrato O desalojo NO laboral')).toEqual([
      { must: ["clausula penal", "contrato"], mustNot: [] },
      { must: ["desalojo"], mustNot: ["laboral"] },
    ]);
    expect(matchesBooleanQuery("contrato con clausula penal", '"cláusula penal" Y contrato')).toBe(true);
    expect(matchesBooleanQuery("contratación de personal", '"contrato" NO personal')).toBe(false);
    expect(matchesBooleanQuery("proceso de arrendamiento", "desalojo O arrendamiento")).toBe(true);
    expect(matchesBooleanQuery("proceso laboral", "desalojo O arrendamiento")).toBe(false);
  });

  it("mantiene la compatibilidad con AND, OR y NOT en cualquier combinación de mayúsculas", () => {
    expect(parseBooleanQuery("contrato AND civil or desalojo NOT laboral")).toEqual([
      { must: ["contrato", "civil"], mustNot: [] },
      { must: ["desalojo"], mustNot: ["laboral"] },
    ]);
    expect(parseBooleanQuery("contrato and civil Or desalojo not laboral")).toEqual(
      parseBooleanQuery("contrato Y civil O desalojo NO laboral"),
    );
  });

  it("conserva las palabras españolas en minúsculas como términos normales", () => {
    expect(parseBooleanQuery("pago y entrega")).toEqual([
      { must: ["pago", "y", "entrega"], mustNot: [] },
    ]);
    expect(parseBooleanQuery("pago o entrega")).toEqual([
      { must: ["pago", "o", "entrega"], mustNot: [] },
    ]);
    expect(parseBooleanQuery("despido no nulo")).toEqual([
      { must: ["despido", "no", "nulo"], mustNot: [] },
    ]);
    expect(matchesBooleanQuery(fold("El despido no es nulo"), "despido no nulo")).toBe(true);
    expect(parseBooleanQuery("contrato No laboral")).toEqual([
      { must: ["contrato", "no", "laboral"], mustNot: [] },
    ]);
  });

  it("respeta los operadores dentro de frases exactas y de otras palabras", () => {
    expect(parseBooleanQuery('"compra O venta" Y "NO renovación"')).toEqual([
      { must: ["compra o venta", "no renovacion"], mustNot: [] },
    ]);
    expect(parseBooleanQuery('"compra OR venta" O "NO" -"Y"')).toEqual([
      { must: ["compra or venta"], mustNot: [] },
      { must: ["no"], mustNot: ["y"] },
    ]);
    expect(parseBooleanQuery("YORE NORTE ORDEN NOTARIA")).toEqual([
      { must: ["yore", "norte", "orden", "notaria"], mustNot: [] },
    ]);
  });

  it("permite mezclar idiomas y excluir con un guion", () => {
    expect(parseBooleanQuery('contrato AND civil O desalojo -laboral OR multa NO "pago parcial"')).toEqual([
      { must: ["contrato", "civil"], mustNot: [] },
      { must: ["desalojo"], mustNot: ["laboral"] },
      { must: ["multa"], mustNot: ["pago parcial"] },
    ]);
    expect(parseBooleanQuery("   ")).toEqual([]);
    expect(parseBooleanQuery("Y O NO")).toEqual([]);
  });

  it("devuelve los mismos resultados con operadores en español y en inglés", () => {
    const spanish = searchJurisprudence({ query: '"cláusula penal" O desalojo NO laboral' });
    const english = searchJurisprudence({ query: '"cláusula penal" OR desalojo NOT laboral' });
    expect(spanish.length).toBeGreaterThan(0);
    expect(spanish.map((item) => item.id)).toEqual(english.map((item) => item.id));
  });
});

import { jurisprudence } from "@/lib/data/jurisprudence";
import type { EntityKind, JurisprudenceRecord } from "@/lib/types";

export type JurisprudenceFilters = {
  query?: string;
  entity?: EntityKind | "Todas";
  materia?: string | "Todas";
  year?: number | "Todos";
};

export function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function haystack(record: JurisprudenceRecord) {
  return fold(
    [
      record.title,
      record.sumilla,
      record.ratio,
      record.excerpt,
      record.materia,
      record.caseNumber,
      record.organ,
      record.keywords.join(" "),
    ].join(" "),
  );
}

export function searchJurisprudence(
  filters: JurisprudenceFilters = {},
): JurisprudenceRecord[] {
  const query = fold(filters.query?.trim() ?? "");
  const tokens = query.split(/\s+/).filter(Boolean);

  return jurisprudence
    .filter((record) => {
      if (filters.entity && filters.entity !== "Todas" && record.entity !== filters.entity) {
        return false;
      }
      if (filters.materia && filters.materia !== "Todas" && record.materia !== filters.materia) {
        return false;
      }
      if (filters.year && filters.year !== "Todos" && record.year !== filters.year) {
        return false;
      }
      if (tokens.length === 0) return true;
      const text = haystack(record);
      return tokens.every((token) => text.includes(token));
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getJurisprudenceById(id: string) {
  return jurisprudence.find((record) => record.id === id);
}

export function yearsAvailable() {
  return Array.from(new Set(jurisprudence.map((item) => item.year))).sort(
    (a, b) => b - a,
  );
}

import { inferDocType, inferOutcome, jurisprudence } from "@/lib/data/jurisprudence";
import type { EntityKind, JurisprudenceRecord, LegalDocType, ResolutionOutcome } from "@/lib/types";

export type JurisprudenceFilters = {
  query?: string;
  entity?: EntityKind | "Todas";
  materia?: string | "Todas";
  year?: number | "Todos";
  docType?: LegalDocType | "Todos";
  outcome?: ResolutionOutcome | "Todos";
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
      inferDocType(record),
      inferOutcome(record),
      record.keywords.join(" "),
    ].join(" "),
  );
}

type QueryGroup = {
  must: string[];
  mustNot: string[];
};

/**
 * Parses a legal search query supporting:
 * - Exact phrases in quotes: "clausula penal"
 * - Boolean O (or OR) between clauses: desalojo O arrendamiento
 * - Boolean NO (or NOT) or leading minus: contrato NO laboral / contrato -laboral
 * - Implicit or explicit Y (or AND) within a clause
 * Spanish operators must be uppercase; lowercase Spanish words remain search terms.
 * Legacy English operators remain case-insensitive for compatibility.
 */
export function parseBooleanQuery(raw: string): QueryGroup[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // Split alternatives only outside exact quoted phrases.
  const orParts: string[] = [];
  const separator = /"[^"]+"|\s+(?:O|[Oo][Rr])\s+/g;
  let start = 0;
  let segment: RegExpExecArray | null;
  while ((segment = separator.exec(trimmed)) !== null) {
    if (segment[0].startsWith('"')) continue;
    orParts.push(trimmed.slice(start, segment.index));
    start = separator.lastIndex;
  }
  orParts.push(trimmed.slice(start));
  const groups: QueryGroup[] = [];

  for (const part of orParts) {
    const must: string[] = [];
    const mustNot: string[] = [];
    const regex = /(-?)"([^"]+)"|(\S+)/g;
    let negateNext = false;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(part)) !== null) {
      if (match[2] !== undefined) {
        const phrase = fold(match[2].trim());
        if (!phrase) continue;
        if (match[1] === "-" || negateNext) {
          mustNot.push(phrase);
          negateNext = false;
        } else {
          must.push(phrase);
        }
      } else if (match[3] !== undefined) {
        const token = match[3];
        if (token === "Y" || /^AND$/i.test(token)) continue;
        if (token === "NO" || /^NOT$/i.test(token)) {
          negateNext = true;
          continue;
        }
        if (token.startsWith("-") && token.length > 1) {
          mustNot.push(fold(token.slice(1)));
          negateNext = false;
          continue;
        }
        const folded = fold(token);
        if (negateNext) {
          mustNot.push(folded);
          negateNext = false;
        } else {
          must.push(folded);
        }
      }
    }

    if (must.length > 0 || mustNot.length > 0) {
      groups.push({ must, mustNot });
    }
  }

  return groups;
}

export function matchesBooleanQuery(text: string, rawQuery: string): boolean {
  const groups = parseBooleanQuery(rawQuery);
  if (groups.length === 0) return true;
  return groups.some(
    (group) =>
      group.must.every((term) => text.includes(term)) &&
      group.mustNot.every((term) => !text.includes(term)),
  );
}

export function searchJurisprudence(
  filters: JurisprudenceFilters = {},
): JurisprudenceRecord[] {
  const rawQuery = filters.query?.trim() ?? "";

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
      if (filters.docType && filters.docType !== "Todos" && inferDocType(record) !== filters.docType) {
        return false;
      }
      if (filters.outcome && filters.outcome !== "Todos" && inferOutcome(record) !== filters.outcome) {
        return false;
      }
      if (!rawQuery) return true;
      return matchesBooleanQuery(haystack(record), rawQuery);
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export type FacetBucket = { value: string; count: number };

export function computeJurisprudenceFacets(records: JurisprudenceRecord[]) {
  const countBy = (getter: (r: JurisprudenceRecord) => string): FacetBucket[] => {
    const map = new Map<string, number>();
    for (const r of records) {
      const key = getter(r);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "es"));
  };

  return {
    docTypes: countBy((r) => inferDocType(r)),
    entities: countBy((r) => r.entity),
    materias: countBy((r) => r.materia),
    outcomes: countBy((r) => inferOutcome(r)),
    years: countBy((r) => String(r.year)).sort((a, b) => Number(b.value) - Number(a.value)),
  };
}

export function getJurisprudenceById(id: string) {
  return jurisprudence.find((record) => record.id === id);
}

export function yearsAvailable() {
  return Array.from(new Set(jurisprudence.map((item) => item.year))).sort(
    (a, b) => b - a,
  );
}

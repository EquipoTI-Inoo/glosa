import { searchJurisprudence } from "@/lib/search/jurisprudence";
import type { JurisprudenceRecord, LegalDocType, ResolutionOutcome } from "@/lib/types";
import { sourceByName } from "@/lib/sources/catalog";

export type SourceSearchInput = {
  query?: string;
  materia?: string | "Todas";
  year?: number | "Todos";
  docType?: LegalDocType | "Todos";
  outcome?: ResolutionOutcome | "Todos";
  /** `null` means every source in the catalog. */
  sourceNames: string[] | null;
};

export type SourceHit = JurisprudenceRecord & {
  sourceName: string;
  demo: true;
};

/**
 * Access layer for legal sources.
 * The current adapter only reads the demonstration corpus.
 * A later adapter may call an official index or API. It must not scrape sites.
 */
export interface LegalSourceAdapter {
  readonly mode: "demo" | "live";
  search(input: SourceSearchInput): SourceHit[];
}

const DEMO_SOURCE_BY_ENTITY: Record<JurisprudenceRecord["entity"], string | null> = {
  "Corte Suprema / PJ": "Corte Suprema de Justicia de la República",
  "Tribunal Constitucional": "Tribunal Constitucional",
  Indecopi: "Instituto Nacional de Defensa de la Competencia y de la Protección de la Propiedad Intelectual",
  "Tribunal Fiscal": "Tribunal Fiscal",
  Doctrina: null,
};

export function demoSourceName(record: JurisprudenceRecord) {
  return DEMO_SOURCE_BY_ENTITY[record.entity] ?? record.entity;
}

function recordMatchesSources(record: JurisprudenceRecord, sourceNames: string[] | null) {
  if (sourceNames === null) return true;
  const mapped = DEMO_SOURCE_BY_ENTITY[record.entity];
  if (!mapped) return false;
  if (sourceNames.includes(mapped)) return true;
  if (record.entity === "Corte Suprema / PJ" && sourceNames.includes("Poder Judicial")) return true;
  return false;
}

export const demoSourceAdapter: LegalSourceAdapter = {
  mode: "demo",
  search(input) {
    return searchJurisprudence({
      query: input.query,
      materia: input.materia,
      year: input.year,
      docType: input.docType,
      outcome: input.outcome,
    })
      .filter((record) => recordMatchesSources(record, input.sourceNames))
      .map((record) => ({
        ...record,
        sourceName: demoSourceName(record),
        demo: true as const,
      }));
  },
};

export function getLegalSourceAdapter(): LegalSourceAdapter {
  return demoSourceAdapter;
}

export function catalogNameForDemo(record: JurisprudenceRecord) {
  const name = demoSourceName(record);
  return sourceByName.get(name)?.name ?? name;
}

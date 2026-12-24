import { inferDocType, inferOutcome } from "@/lib/data/jurisprudence";
import type { JurisprudenceRecord, ResolutionOutcome } from "@/lib/types";

export type OutcomeStat = {
  outcome: ResolutionOutcome;
  count: number;
  pct: number;
};

export type YearTrend = {
  year: number;
  total: number;
  fundado: number;
  infundado: number;
};

export type OrganStat = {
  entity: string;
  total: number;
  fundado: number;
  fundadoEnParte: number;
  infundado: number;
  improcedente: number;
  favorabilityPct: number;
};

export type AnalyticsSummary = {
  total: number;
  judicialCount: number;
  fundadoPct: number;
  fundadoEnPartePct: number;
  infundadoPct: number;
  topEntity: string;
  outcomes: OutcomeStat[];
  yearly: YearTrend[];
  byEntity: OrganStat[];
  byMateria: { materia: string; count: number; pct: number }[];
  topKeywords: { keyword: string; count: number }[];
};

export function computeJurisprudenceAnalytics(records: JurisprudenceRecord[]): AnalyticsSummary {
  const total = records.length;
  const judicial = records.filter((r) => inferOutcome(r) !== "No aplica");
  const judicialCount = judicial.length;
  const denom = Math.max(1, judicialCount);

  const outcomeOrder: ResolutionOutcome[] = [
    "Fundado",
    "Fundado en parte",
    "Infundado",
    "Improcedente",
    "No aplica",
  ];

  const outcomeMap = new Map<ResolutionOutcome, number>();
  for (const r of records) {
    const out = inferOutcome(r);
    outcomeMap.set(out, (outcomeMap.get(out) ?? 0) + 1);
  }

  const outcomes: OutcomeStat[] = outcomeOrder
    .map((outcome) => {
      const count = outcomeMap.get(outcome) ?? 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { outcome, count, pct };
    })
    .filter((o) => o.count > 0);

  const fundadoCount = outcomeMap.get("Fundado") ?? 0;
  const fundadoParteCount = outcomeMap.get("Fundado en parte") ?? 0;
  const infundadoCount = outcomeMap.get("Infundado") ?? 0;

  // Yearly trend
  const yearMap = new Map<number, YearTrend>();
  for (const r of records) {
    const row = yearMap.get(r.year) ?? { year: r.year, total: 0, fundado: 0, infundado: 0 };
    row.total += 1;
    const out = inferOutcome(r);
    if (out === "Fundado" || out === "Fundado en parte") row.fundado += 1;
    if (out === "Infundado" || out === "Improcedente") row.infundado += 1;
    yearMap.set(r.year, row);
  }
  const yearly = Array.from(yearMap.values()).sort((a, b) => a.year - b.year);

  // By entity
  const entityMap = new Map<string, OrganStat>();
  for (const r of records) {
    if (inferDocType(r) === "Formulario") continue;
    const row = entityMap.get(r.entity) ?? {
      entity: r.entity,
      total: 0,
      fundado: 0,
      fundadoEnParte: 0,
      infundado: 0,
      improcedente: 0,
      favorabilityPct: 0,
    };
    row.total += 1;
    const out = inferOutcome(r);
    if (out === "Fundado") row.fundado += 1;
    else if (out === "Fundado en parte") row.fundadoEnParte += 1;
    else if (out === "Infundado") row.infundado += 1;
    else if (out === "Improcedente") row.improcedente += 1;
    entityMap.set(r.entity, row);
  }
  const byEntity = Array.from(entityMap.values())
    .map((row) => {
      const resolved = row.fundado + row.fundadoEnParte + row.infundado + row.improcedente;
      return {
        ...row,
        favorabilityPct:
          resolved > 0 ? Math.round(((row.fundado + row.fundadoEnParte) / resolved) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // By materia
  const materiaMap = new Map<string, number>();
  for (const r of records) {
    materiaMap.set(r.materia, (materiaMap.get(r.materia) ?? 0) + 1);
  }
  const byMateria = Array.from(materiaMap.entries())
    .map(([materia, count]) => ({
      materia,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Top keywords
  const kwMap = new Map<string, number>();
  for (const r of records) {
    for (const kw of r.keywords) {
      const k = kw.toLowerCase().trim();
      kwMap.set(k, (kwMap.get(k) ?? 0) + 1);
    }
  }
  const topKeywords = Array.from(kwMap.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword, "es"))
    .slice(0, 12);

  return {
    total,
    judicialCount,
    fundadoPct: Math.round((fundadoCount / denom) * 100),
    fundadoEnPartePct: Math.round((fundadoParteCount / denom) * 100),
    infundadoPct: Math.round((infundadoCount / denom) * 100),
    topEntity: byEntity[0]?.entity ?? "Sin datos",
    outcomes,
    yearly,
    byEntity,
    byMateria,
    topKeywords,
  };
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { entities, materias } from "@/lib/data/jurisprudence";
import { computeJurisprudenceAnalytics } from "@/lib/modules/analytics";
import { searchJurisprudence, yearsAvailable } from "@/lib/search/jurisprudence";
import { useWorkspace } from "@/lib/store/workspace";
import type { EntityKind } from "@/lib/types";

export function AnalyticsView() {
  const router = useRouter();
  const { setPendingPrompt } = useWorkspace();
  const [entity, setEntity] = useState<EntityKind | "Todas">("Todas");
  const [materia, setMateria] = useState<string>("Todas");
  const [yearFrom, setYearFrom] = useState<number>(2020);
  const [keywordFilter, setKeywordFilter] = useState<string>("");

  const years = useMemo(() => yearsAvailable(), []);

  const filteredRecords = useMemo(() => {
    const base = searchJurisprudence({
      entity,
      materia,
      query: keywordFilter,
    });
    return base.filter((r) => r.year >= yearFrom);
  }, [entity, materia, yearFrom, keywordFilter]);

  const stats = useMemo(() => computeJurisprudenceAnalytics(filteredRecords), [filteredRecords]);
  const maxYearTotal = Math.max(1, ...stats.yearly.map((y) => y.total));

  function askChatStrategy() {
    setPendingPrompt(
      `Con base en los criterios jurisprudenciales de ${materia === "Todas" ? "todas las materias" : materia} (${entity}), resume los argumentos con mayor probabilidad de éxito (tasa fundada actual: ${stats.fundadoPct}%).`,
    );
    router.push("/chat");
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
        Inteligencia jurisprudencial
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-serif text-3xl">Analytics jurídico</h1>
          <span className="rounded-[12px] bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
        </div>
        <button
          type="button"
          onClick={askChatStrategy}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg hover:opacity-95"
        >
          Llevar tendencia al chat
        </button>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">
        Explora tendencias de criterios, distribución porcentual de fallos y resultados por sala u órgano jurisdiccional sobre el corpus de demostración.
      </p>

      {/* Filtros */}
      <div className="mt-5 grid gap-3 rounded-[12px] border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-ink-2">
          Órgano jurisdiccional
          <select
            value={entity}
            onChange={(e) => setEntity(e.target.value as EntityKind | "Todas")}
            className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
          >
            <option value="Todas">Todos los órganos</option>
            {entities.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-ink-2">
          Materia
          <select
            value={materia}
            onChange={(e) => setMateria(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
          >
            <option value="Todas">Todas las materias</option>
            {materias.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-ink-2">
          Desde el año
          <select
            value={yearFrom}
            onChange={(e) => setYearFrom(Number(e.target.value))}
            className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
          >
            {[...years].reverse().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-ink-2">
          Voz o concepto
          <input
            value={keywordFilter}
            onChange={(e) => setKeywordFilter(e.target.value)}
            placeholder="Ej.: penalidad, desalojo…"
            className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
          />
        </label>
      </div>

      {/* KPIs */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-xs text-ink-2">Documentos analizados</p>
          <p className="mt-1 font-serif text-3xl tabular-nums text-ink">{stats.total}</p>
          <p className="mt-1 text-[11px] text-ink-3">{stats.judicialCount} con sentido de fallo</p>
        </article>
        <article className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-xs text-ink-2">Tasa fundada</p>
          <p className="mt-1 font-serif text-3xl tabular-nums text-risk-low">{stats.fundadoPct}%</p>
          <p className="mt-1 text-[11px] text-ink-3">+{stats.fundadoEnPartePct}% fundada en parte</p>
        </article>
        <article className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-xs text-ink-2">Tasa infundada</p>
          <p className="mt-1 font-serif text-3xl tabular-nums text-risk-high">{stats.infundadoPct}%</p>
          <p className="mt-1 text-[11px] text-ink-3">Sobre resoluciones con fallo</p>
        </article>
        <article className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-xs text-ink-2">Órgano predominante</p>
          <p className="mt-1 font-serif text-xl leading-snug text-ink">{stats.topEntity}</p>
          <p className="mt-1 text-[11px] text-ink-3">Mayor volumen en la selección</p>
        </article>
      </div>

      {/* Gráficas */}
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {/* Distribución de fallos */}
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium text-ink">Distribución porcentual de fallos</h2>
          <p className="mt-0.5 text-xs text-ink-2">Proporción por sentido resolutivo en la muestra filtrada.</p>
          <div className="mt-4 space-y-3">
            {stats.outcomes.map((item) => {
              const barColor =
                item.outcome === "Fundado"
                  ? "bg-risk-low-solid"
                  : item.outcome === "Fundado en parte"
                    ? "bg-risk-medium-solid"
                    : item.outcome === "Infundado" || item.outcome === "Improcedente"
                      ? "bg-risk-high-solid"
                      : "bg-tinta";
              return (
                <div key={item.outcome}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{item.outcome}</span>
                    <span className="tabular-nums text-ink-2">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-[12px] bg-surface-2">
                    <div
                      className={`h-full rounded-[12px] ${barColor}`}
                      style={{ width: `${Math.max(4, item.pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tendencia anual */}
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium text-ink">Tendencia anual de criterios</h2>
          <p className="mt-0.5 text-xs text-ink-2">Volumen total y fallos favorables por año.</p>
          <div className="mt-4 flex items-end gap-3 overflow-x-auto pb-1" style={{ minHeight: 170 }}>
            {stats.yearly.map((row) => {
              const totalH = Math.max(16, Math.round((row.total / maxYearTotal) * 120));
              const favH = Math.round((row.fundado / maxYearTotal) * 120);
              return (
                <div key={row.year} className="flex flex-1 min-w-[44px] flex-col items-center gap-1.5">
                  <span className="text-[11px] tabular-nums text-ink-2">{row.total}</span>
                  <div className="flex w-full max-w-[42px] items-end justify-center gap-1" style={{ height: 124 }}>
                    <div
                      title={`Total ${row.year}: ${row.total}`}
                      className="w-3.5 rounded-t bg-tinta"
                      style={{ height: totalH }}
                    />
                    <div
                      title={`Favorables ${row.year}: ${row.fundado}`}
                      className="w-3.5 rounded-t bg-risk-low-solid"
                      style={{ height: Math.max(4, favH) }}
                    />
                  </div>
                  <span className="text-xs font-medium tabular-nums text-ink">{row.year}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center gap-4 text-[11px] text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-tinta" /> Total registros
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-risk-low-solid" /> Fundado / en parte
            </span>
          </div>
        </section>

        {/* Análisis por órgano */}
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium text-ink">Resultados por órgano jurisdiccional</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-ink-2">
                  <th className="py-2 pr-2 font-medium">Órgano</th>
                  <th className="py-2 px-2 font-medium text-right">Total</th>
                  <th className="py-2 px-2 font-medium text-right">Fundado</th>
                  <th className="py-2 px-2 font-medium text-right">Infundado</th>
                  <th className="py-2 pl-2 font-medium text-right">% Fav.</th>
                </tr>
              </thead>
              <tbody>
                {stats.byEntity.map((row) => (
                  <tr key={row.entity} className="border-b border-border last:border-0">
                    <td className="py-2 pr-2 font-medium text-ink">{row.entity}</td>
                    <td className="py-2 px-2 text-right tabular-nums text-ink-2">{row.total}</td>
                    <td className="py-2 px-2 text-right tabular-nums text-risk-low">
                      {row.fundado + row.fundadoEnParte}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums text-risk-high">
                      {row.infundado + row.improcedente}
                    </td>
                    <td className="py-2 pl-2 text-right font-medium tabular-nums text-ink">
                      {row.favorabilityPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Voces jurídicas y materias */}
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium text-ink">Voces jurídicas y conceptos frecuentes</h2>
          <p className="mt-0.5 text-xs text-ink-2">Haz clic en un concepto para filtrar las métricas.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {stats.topKeywords.map((kw) => {
              const active = keywordFilter.toLowerCase() === kw.keyword;
              return (
                <button
                  key={kw.keyword}
                  type="button"
                  onClick={() => setKeywordFilter(active ? "" : kw.keyword)}
                  className={`rounded-[12px] border px-2.5 py-1 text-xs transition ${
                    active
                      ? "border-primary bg-primary text-primary-fg"
                      : "border-border bg-surface-2 text-ink hover:bg-surface-3"
                  }`}
                >
                  {kw.keyword} <span className="ml-1 opacity-75">({kw.count})</span>
                </button>
              );
            })}
          </div>

          <h3 className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink-2">
            Participación por materia
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs">
            {stats.byMateria.slice(0, 6).map((m) => (
              <li key={m.materia} className="flex items-center justify-between">
                <span className="text-ink">{m.materia}</span>
                <span className="tabular-nums text-ink-2">
                  {m.count} ({m.pct}%)
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

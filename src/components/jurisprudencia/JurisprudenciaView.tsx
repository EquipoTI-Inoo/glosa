"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { brand } from "@/lib/brand";
import { citationFromSource } from "@/lib/citations";
import { inferDocType, inferOutcome, materias } from "@/lib/data/jurisprudence";
import { computeJurisprudenceFacets, yearsAvailable } from "@/lib/search/jurisprudence";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import { selectedSourceNames, useSourceSelection } from "@/lib/sources/selection";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { SourceSelector } from "@/components/sources/SourceSelector";
import { useWorkspace } from "@/lib/store/workspace";
import type { JurisprudenceRecord, LegalDocType, ResolutionOutcome } from "@/lib/types";

const DOC_TYPES: (LegalDocType | "Todos")[] = [
  "Todos",
  "Jurisprudencia",
  "Legislación",
  "Gaceta",
  "Doctrina",
  "Formulario",
];

const OUTCOMES: (ResolutionOutcome | "Todos")[] = [
  "Todos",
  "Fundado",
  "Fundado en parte",
  "Infundado",
  "Improcedente",
  "No aplica",
];

export function JurisprudenciaView() {
  const router = useRouter();
  const { setSource, setPendingPrompt } = useWorkspace();
  const selection = useSourceSelection();
  const [query, setQuery] = useState("");
  const [materia, setMateria] = useState("Todas");
  const [year, setYear] = useState<number | "Todos">("Todos");
  const [docType, setDocType] = useState<LegalDocType | "Todos">("Todos");
  const [outcome, setOutcome] = useState<ResolutionOutcome | "Todos">("Todos");
  const [copied, setCopied] = useState<string | null>(null);

  const results = useMemo(
    () =>
      getLegalSourceAdapter().search({
        query,
        materia,
        year,
        docType,
        outcome,
        sourceNames: selectedSourceNames(selection),
      }),
    [query, materia, year, docType, outcome, selection],
  );

  const facets = useMemo(() => computeJurisprudenceFacets(results), [results]);

  function openSource(record: JurisprudenceRecord) {
    const citation = citationFromSource(record.id);
    if (citation) {
      setSource(citation);
    } else {
      setSource({
        id: record.id,
        sourceId: record.id,
        label: record.caseNumber,
        title: record.title,
        locator: `${record.organ} · ${record.date}`,
        excerpt: record.excerpt,
        url: record.url,
        kind: inferDocType(record) === "Legislación" ? "norma" : "jurisprudencia",
      });
    }
  }

  async function copyCite(record: JurisprudenceRecord & { sourceName?: string }) {
    const line = `${record.title}. Demo. ${record.sourceName ?? record.entity}, ${record.caseNumber} (${record.date}). ${record.excerpt}`;
    await navigator.clipboard.writeText(line);
    setCopied(record.id);
  }

  function sendToChat(record: JurisprudenceRecord) {
    setPendingPrompt(
      `Usa esta ficha en el análisis: ${record.caseNumber}. ${record.title}. ${record.sumilla}`,
    );
    router.push("/chat");
  }

  function resetFilters() {
    setQuery("");
    setMateria("Todas");
    setYear("Todos");
    setDocType("Todos");
    setOutcome("Todos");
  }

  const hasActiveFilters =
    Boolean(query.trim()) ||
    materia !== "Todas" ||
    year !== "Todos" ||
    docType !== "Todos" ||
    outcome !== "Todos";

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <span className="v6-eyebrow">Buscador especializado · Corpus ilustrativo</span>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[28px] font-medium tracking-[-0.025em] sm:text-[32px]">
            Jurisprudencia, normativa <span className="v6-grad">y doctrina</span>
          </h1>
          <span className="rounded-[12px] border border-border-strong px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
            Demo
          </span>
        </div>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">{brand.demoNotice}</p>

      <div className="mt-4">
        <SourceSelector compact />
      </div>

      {/* Buscador con operadores */}
      <form
        className="mt-5 rounded-[12px] border border-border bg-card p-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-3 md:grid-cols-4">
          <label className="md:col-span-4 text-sm">
            <span className="block text-xs font-medium text-ink-2">
              Búsqueda con operadores lógicos (frase exacta &quot;...&quot;, AND, OR, NOT)
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Ej.: "cláusula penal" OR desalojo NOT laboral'
              className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
            />
          </label>

          <label className="text-xs text-ink-2">
            Tipo de documento
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as LegalDocType | "Todos")}
              className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
            >
              {DOC_TYPES.map((item) => (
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
              onChange={(event) => setMateria(event.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
            >
              <option value="Todas">Todas</option>
              {materias.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-ink-2">
            Sentido del fallo
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as ResolutionOutcome | "Todos")}
              className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
            >
              {OUTCOMES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-ink-2">
            Año
            <select
              value={year}
              onChange={(event) =>
                setYear(event.target.value === "Todos" ? "Todos" : Number(event.target.value))
              }
              className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
            >
              <option value="Todos">Todos</option>
              {yearsAvailable().map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-ink-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>Ejemplos rápidos:</span>
            {[
              '"cláusula penal"',
              "desalojo OR arrendamiento",
              "29733 NOT laboral",
              "formulario",
            ].map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setQuery(example)}
                className="rounded border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-ink hover:bg-surface-3"
              >
                {example}
              </button>
            ))}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-primary-text hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </form>

      {/* Facetas + resultados */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[240px_1fr]">
        <aside aria-label="Facetas de resultados" className="space-y-4">
          <section className="rounded-[12px] border border-border bg-card p-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Por tipo ({results.length})
            </h2>
            <ul className="mt-2 space-y-1">
              {facets.docTypes.map((bucket) => (
                <li key={bucket.value}>
                  <button
                    type="button"
                    onClick={() =>
                      setDocType(
                        docType === bucket.value ? "Todos" : (bucket.value as LegalDocType),
                      )
                    }
                    className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs ${
                      docType === bucket.value
                        ? "bg-primary-subtle font-medium text-primary-text"
                        : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    <span className="truncate">{bucket.value}</span>
                    <span className="tabular-nums">{bucket.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[12px] border border-border bg-card p-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Sentido del fallo
            </h2>
            <ul className="mt-2 space-y-1">
              {facets.outcomes.map((bucket) => (
                <li key={bucket.value}>
                  <button
                    type="button"
                    onClick={() =>
                      setOutcome(
                        outcome === bucket.value ? "Todos" : (bucket.value as ResolutionOutcome),
                      )
                    }
                    className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs ${
                      outcome === bucket.value
                        ? "bg-primary-subtle font-medium text-primary-text"
                        : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    <span className="truncate">{bucket.value}</span>
                    <span className="tabular-nums">{bucket.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[12px] border border-border bg-card p-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-2">
              Materias activas
            </h2>
            <ul className="mt-2 space-y-1">
              {facets.materias.slice(0, 7).map((bucket) => (
                <li key={bucket.value}>
                  <button
                    type="button"
                    onClick={() => setMateria(materia === bucket.value ? "Todas" : bucket.value)}
                    className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs ${
                      materia === bucket.value
                        ? "bg-primary-subtle font-medium text-primary-text"
                        : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                    }`}
                  >
                    <span className="truncate">{bucket.value}</span>
                    <span className="tabular-nums">{bucket.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="min-w-0 space-y-3">
          <p className="text-xs text-ink-2">
            {results.length} {results.length === 1 ? "resultado encontrado" : "resultados encontrados"}
          </p>

          {results.length === 0 ? (
            <div className="rounded-[12px] border border-border bg-card p-6 text-center">
              <p className="text-sm font-medium text-ink">No hay documentos que coincidan con los filtros.</p>
              <p className="mt-1 text-xs text-ink-2">
                Prueba quitando un operador NOT o limpiando las facetas seleccionadas.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
              >
                Restablecer búsqueda
              </button>
            </div>
          ) : (
            results.map((record) => {
              const kind = inferDocType(record);
              const resOutcome = inferOutcome(record);
              return (
                <article
                  key={record.id}
                  className="rounded-[12px] border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-tinta-subtle px-2 py-0.5 font-medium text-tinta">
                      {kind}
                    </span>
                    <span className="rounded bg-surface-2 px-2 py-0.5 text-ink-2">
                      {record.materia}
                    </span>
                    {resOutcome !== "No aplica" && (
                      <span
                        className={
                          resOutcome === "Fundado"
                            ? "badge-risk badge-risk-low"
                            : resOutcome === "Fundado en parte"
                              ? "badge-risk badge-risk-medium"
                              : "badge-risk badge-risk-high"
                        }
                      >
                        {resOutcome}
                      </span>
                    )}
                    <span className="cite text-ink-2">
                      {record.caseNumber} · {record.date}
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-xl text-ink">{record.title}</h2>
                  <p className="mt-1 text-xs text-ink-2">
                    {record.sourceName ?? record.entity} · {record.organ}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-ink">{record.sumilla}</p>
                  <p className="mt-2 border-l-2 border-primary pl-3 text-xs leading-5 text-ink-2">
                    <strong className="text-ink">Criterio:</strong> {record.ratio}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSource(record)}
                      className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-ink hover:bg-surface-2"
                    >
                      Ver fuente
                    </button>
                    <button
                      type="button"
                      onClick={() => copyCite(record)}
                      className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-ink hover:bg-surface-2"
                    >
                      {copied === record.id ? "Cita copiada" : "Copiar cita"}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendToChat(record)}
                      className="rounded-md bg-primary px-2.5 py-1 text-xs text-primary-fg hover:opacity-95"
                    >
                      Analizar en chat
                    </button>
                    <SaveToCase
                      kind="jurisprudencia"
                      title={`${record.caseNumber} · ${record.title}`}
                      body={record.sumilla}
                      href="/jurisprudencia"
                    />
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

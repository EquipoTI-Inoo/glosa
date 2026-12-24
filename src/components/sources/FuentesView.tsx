"use client";

import { useMemo, useState } from "react";
import { VirtualSourceList } from "@/components/sources/VirtualSourceList";
import {
  ALPHABET,
  MOST_SEARCHED,
  SOURCE_CATEGORIES,
  legalSources,
  searchSources,
  type SourceCategory,
} from "@/lib/sources/catalog";
import {
  isSourceSelected,
  selectMostSearched,
  setSourceSelection,
  toggleSourceName,
  useSourceSelection,
} from "@/lib/sources/selection";

export function FuentesView() {
  const selection = useSourceSelection();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SourceCategory | "Todas">("Todas");
  const [letter, setLetter] = useState<string | "Todas">("Todas");

  const results = useMemo(() => searchSources(query, category, letter), [query, category, letter]);
  const selectedCount = selection.all ? legalSources.length : selection.names.length;

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden px-4 py-4 lg:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Directorio</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-serif text-3xl">Fuentes</h1>
        <span className="rounded-[12px] bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-2">
        Catálogo de {legalSources.length.toLocaleString("es-PE")} entidades. El contenido que Glosa muestra hoy es de
        demostración y no proviene en vivo de estas entidades. El índice oficial se conectará después, sin scraping.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar entidad o sigla"
          className="w-full min-w-0 flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm"
          aria-label="Buscar entidad"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as SourceCategory | "Todas")}
          className="rounded-md border border-border bg-card px-2 py-2 text-sm"
          aria-label="Categoría"
        >
          <option>Todas</option>
          {SOURCE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        <button
          type="button"
          className={`rounded px-1.5 py-0.5 text-xs ${letter === "Todas" ? "bg-primary text-primary-foreground" : "hover:bg-surface-2"}`}
          onClick={() => setLetter("Todas")}
        >
          Todas
        </button>
        {ALPHABET.map((item) => (
          <button
            key={item}
            type="button"
            className={`rounded px-1.5 py-0.5 text-xs ${letter === item ? "bg-primary text-primary-foreground" : "hover:bg-surface-2"}`}
            onClick={() => setLetter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <p className="text-xs font-medium text-ink-2">Más buscadas</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {MOST_SEARCHED.map((item) => (
            <button
              key={item.name}
              type="button"
              title={item.name}
              className="rounded-[12px] border border-border px-2 py-0.5 text-xs hover:bg-surface-2"
              onClick={() => {
                setQuery(item.name);
                setLetter("Todas");
                setCategory("Todas");
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <p className="text-ink-2">
          {results.length.toLocaleString("es-PE")} {results.length === 1 ? "resultado" : "resultados"} · {selectedCount.toLocaleString("es-PE")} {selectedCount === 1 ? "seleccionada" : "seleccionadas"}
        </p>
        <button type="button" className="rounded-md border border-border px-2 py-1 text-xs" onClick={() => setSourceSelection({ all: true, names: [] })}>
          Todas
        </button>
        <button type="button" className="rounded-md border border-border px-2 py-1 text-xs" onClick={selectMostSearched}>
          Más buscadas
        </button>
        <button type="button" className="rounded-md border border-border px-2 py-1 text-xs" onClick={() => setSourceSelection({ all: false, names: [] })}>
          Ninguna
        </button>
      </div>

      {!selection.all && selection.names.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selection.names.slice(0, 6).map((name) => (
            <button
              key={name}
              type="button"
              className="max-w-full truncate rounded-[12px] bg-tinta-subtle px-2 py-0.5 text-xs text-tinta"
              onClick={() => toggleSourceName(name)}
              title={name}
            >
              {name}
            </button>
          ))}
          {selection.names.length > 6 ? <span className="text-xs text-ink-2">+{selection.names.length - 6}</span> : null}
        </div>
      )}

      <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-border bg-card">
        <VirtualSourceList
          sources={results}
          selected={(name) => isSourceSelected(name, selection)}
          onToggle={toggleSourceName}
        />
      </div>
    </div>
  );
}

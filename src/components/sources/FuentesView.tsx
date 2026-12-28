"use client";

import { useMemo, useState } from "react";
import { VirtualSourceList } from "@/components/sources/VirtualSourceList";
import { DemoBadge, PageHeader } from "@/components/ui/PageHeader";
import { cn } from "@/lib/cn";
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

const chip = "rounded-[8px] border border-border px-2 py-0.5 text-xs hover:bg-surface-2";

export function FuentesView() {
  const selection = useSourceSelection();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SourceCategory | "Todas">("Todas");
  const [letter, setLetter] = useState<string | "Todas">("Todas");

  const results = useMemo(() => searchSources(query, category, letter), [query, category, letter]);
  const selectedCount = selection.all ? legalSources.length : selection.names.length;

  return (
    /*
      Alto acotado al de <main> (h-full) para que la lista virtual tenga su propio scroll.
      min-h evita que en pantallas bajas/móvil la lista quede aplastada: en ese caso
      desplaza <main>, nunca el documento ni la barra lateral.
    */
    <div className="flex h-full min-h-[600px] min-w-0 flex-col px-4 py-5 lg:px-8 lg:py-6">
      <PageHeader
        title="Fuentes"
        badge={<DemoBadge title="Catálogo de demostración: el contenido no proviene en vivo de estas entidades." />}
        description={`${legalSources.length.toLocaleString("es-PE")} entidades. Elige cuáles consulta Alexia.`}
      />

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar entidad o sigla"
          className="w-full min-w-0 flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm"
          aria-label="Buscar entidad"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as SourceCategory | "Todas")}
          className="min-w-0 rounded-md border border-border bg-card px-2 py-2 text-sm sm:max-w-[260px]"
          aria-label="Categoría"
        >
          <option value="Todas">Todas las categorías</option>
          {SOURCE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Filtrar por inicial">
        {(["Todas", ...ALPHABET] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={letter === item}
            className={cn(
              "min-w-6 rounded px-1.5 py-0.5 text-xs",
              letter === item ? "bg-primary text-primary-foreground" : "text-ink-2 hover:bg-surface-2",
            )}
            onClick={() => setLetter(item)}
          >
            {item === "Todas" ? "A–Z" : item}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-ink-2">Más buscadas</span>
        {MOST_SEARCHED.map((item) => (
          <button
            key={item.name}
            type="button"
            title={item.name}
            className={chip}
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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-ink-2" aria-live="polite">
          {results.length.toLocaleString("es-PE")} {results.length === 1 ? "resultado" : "resultados"} ·{" "}
          {selectedCount.toLocaleString("es-PE")} {selectedCount === 1 ? "seleccionada" : "seleccionadas"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Selección rápida">
          <span className="text-xs text-ink-3">Seleccionar:</span>
          <button type="button" className={chip} onClick={() => setSourceSelection({ all: true, names: [] })}>
            Todas
          </button>
          <button type="button" className={chip} onClick={selectMostSearched}>
            Más buscadas
          </button>
          <button type="button" className={chip} onClick={() => setSourceSelection({ all: false, names: [] })}>
            Ninguna
          </button>
        </div>
      </div>

      {!selection.all && selection.names.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selection.names.slice(0, 6).map((name) => (
            <button
              key={name}
              type="button"
              className="max-w-full truncate rounded-[8px] bg-tinta-subtle px-2 py-0.5 text-xs text-tinta"
              onClick={() => toggleSourceName(name)}
              title={`Quitar ${name}`}
            >
              {name}
            </button>
          ))}
          {selection.names.length > 6 ? <span className="text-xs text-ink-2">+{selection.names.length - 6}</span> : null}
        </div>
      )}

      <div className="mt-3 flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-[12px] border border-border bg-card">
        <VirtualSourceList
          sources={results}
          selected={(name) => isSourceSelected(name, selection)}
          onToggle={toggleSourceName}
        />
      </div>
    </div>
  );
}

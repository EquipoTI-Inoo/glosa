"use client";

import { useMemo, useState } from "react";
import { MOST_SEARCHED, legalSources, searchSources } from "@/lib/sources/catalog";
import {
  isSourceSelected,
  selectMostSearched,
  setSourceSelection,
  toggleSourceName,
  useSourceSelection,
} from "@/lib/sources/selection";

export function SourceSelector({ compact = false }: { compact?: boolean }) {
  const selection = useSourceSelection();
  const [open, setOpen] = useState(!compact);
  const [query, setQuery] = useState("");

  const matches = useMemo(() => searchSources(query, "Todas", "Todas").slice(0, 40), [query]);
  const chips = selection.all
    ? []
    : selection.names.slice(0, 8).map((name) => legalSources.find((source) => source.name === name)?.name ?? name);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          Fuentes: {selection.all ? "Todas" : `${selection.names.length} elegidas`}
        </button>
        <button type="button" className="rounded-md border border-border px-2.5 py-1.5 text-xs" onClick={() => setSourceSelection({ all: true, names: [] })}>
          Todas
        </button>
        <button type="button" className="rounded-md border border-border px-2.5 py-1.5 text-xs" onClick={selectMostSearched}>
          Más buscadas
        </button>
      </div>
      {!selection.all && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((name) => (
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
          {selection.names.length > chips.length ? (
            <span className="text-xs text-ink-2">+{selection.names.length - chips.length}</span>
          ) : null}
          {selection.names.length === 0 ? <span className="text-xs text-ink-2">Ninguna fuente elegida.</span> : null}
        </div>
      )}
      {open && (
        <div className="mt-2 rounded-[12px] border border-border bg-card p-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar entidad"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            aria-label="Buscar entidad"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MOST_SEARCHED.map((item) => (
              <button
                key={item.name}
                type="button"
                title={item.name}
                className="rounded-[12px] border border-border px-2 py-0.5 text-xs hover:bg-surface-2"
                onClick={() => {
                  if (selection.all) setSourceSelection({ all: false, names: [item.name] });
                  else toggleSourceName(item.name);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <ul className="mt-2 max-h-56 overflow-y-auto">
            {matches.map((source) => (
              <li key={source.id}>
                <label className="flex items-start gap-2 py-1 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={isSourceSelected(source.name, selection)}
                    onChange={() => toggleSourceName(source.name)}
                  />
                  <span className="min-w-0">
                    <span className="block">{source.name}</span>
                    <span className="block text-xs text-ink-2">{source.category}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-2">
            {query
              ? `${matches.length} coincidencias`
              : `Escribe para buscar entre ${legalSources.length.toLocaleString("es-PE")} entidades.`}
          </p>
        </div>
      )}
    </div>
  );
}

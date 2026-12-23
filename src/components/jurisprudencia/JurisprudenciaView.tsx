"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { brand } from "@/lib/brand";
import { citationFromSource } from "@/lib/citations";
import { materias } from "@/lib/data/jurisprudence";
import { yearsAvailable } from "@/lib/search/jurisprudence";
import { getLegalSourceAdapter } from "@/lib/sources/adapter";
import { selectedSourceNames, useSourceSelection } from "@/lib/sources/selection";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { SourceSelector } from "@/components/sources/SourceSelector";
import { useWorkspace } from "@/lib/store/workspace";
import type { JurisprudenceRecord } from "@/lib/types";

export function JurisprudenciaView() {
  const router = useRouter();
  const { setSource, setPendingPrompt } = useWorkspace();
  const selection = useSourceSelection();
  const [query, setQuery] = useState("");
  const [materia, setMateria] = useState("Todas");
  const [year, setYear] = useState<number | "Todos">("Todos");
  const [copied, setCopied] = useState<string | null>(null);

  const results = useMemo(
    () =>
      getLegalSourceAdapter().search({
        query,
        materia,
        year,
        sourceNames: selectedSourceNames(selection),
      }),
    [query, materia, year, selection],
  );

  function openSource(record: JurisprudenceRecord) {
    const citation = citationFromSource(record.id);
    if (citation) setSource(citation);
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

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
        Investigación
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <h1 className="font-serif text-3xl">Jurisprudencia y doctrina</h1>
        <span className="rounded-full bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-ink-2">{brand.demoNotice}</p>

      <div className="mt-4">
        <SourceSelector compact />
      </div>

      <form
        className="mt-5 grid gap-2 md:grid-cols-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="md:col-span-3 text-sm">
          <span className="sr-only">Buscar</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por materia, expediente o palabra clave…"
            className="w-full rounded-md border border-line bg-surface px-3 py-2"
          />
        </label>
        <select
          value={materia}
          onChange={(event) => setMateria(event.target.value)}
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm"
          aria-label="Materia"
        >
          <option>Todas</option>
          {materias.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          value={year}
          onChange={(event) =>
            setYear(event.target.value === "Todos" ? "Todos" : Number(event.target.value))
          }
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm"
          aria-label="Año"
        >
          <option>Todos</option>
          {yearsAvailable().map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <p className="self-center text-sm text-ink-2">{results.length} fichas de demostración</p>
      </form>

      {results.length === 0 ? (
        <p className="mt-5 text-sm text-ink-2">
          No hay fichas de demostración para las fuentes elegidas. El índice en vivo de esas entidades todavía no está conectado.
        </p>
      ) : null}

      <ul className="mt-5 grid gap-3">
        {results.map((record) => (
          <li key={record.id}>
            <article className="rounded-xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-2">
                <span className="mr-2 rounded-full bg-risk-medium-soft px-1.5 py-0.5 text-[10px] font-semibold text-risk-medium">
                  Demo
                </span>
                {record.sourceName} · {record.caseNumber} · {record.date} · {record.materia}
              </p>
              <h2 className="mt-1 font-serif text-xl">{record.title}</h2>
              <p className="mt-2 text-sm leading-6">{record.sumilla}</p>
              <p className="mt-2 text-sm leading-6 text-ink-2">
                <span className="font-medium text-ink">Ratio decidendi. </span>
                {record.ratio}
              </p>
              <blockquote className="mt-3 border-l-2 border-accent pl-3 font-serif text-sm leading-6">
                {record.excerpt}
              </blockquote>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-md border border-line px-3 py-1.5 text-xs"
                  onClick={() => openSource(record)}
                >
                  Ver extracto
                </button>
                <button
                  type="button"
                  className="rounded-md border border-line px-3 py-1.5 text-xs"
                  onClick={() => void copyCite(record)}
                >
                  {copied === record.id ? "Cita copiada" : "Copiar cita"}
                </button>
                <button
                  type="button"
                  className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
                  onClick={() => sendToChat(record)}
                >
                  Enviar al chat
                </button>
                <SaveToCase
                  kind={record.entity === "Doctrina" ? "literatura" : "jurisprudencia"}
                  title={record.title}
                  body={`${record.sourceName}. ${record.caseNumber}. ${record.sumilla}`}
                  href="/jurisprudencia"
                />
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}

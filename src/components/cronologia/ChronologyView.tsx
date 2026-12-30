"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { downloadText } from "@/lib/modules/timesheet";
import { useOps } from "@/lib/store/ops";
import { PageHeader } from "@/components/ui/PageHeader";
import { casePrimaryLabel, caseTag } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { limaToday } from "@/lib/time";

export function ChronologyView() {
  const { activeMatter, matters, setActiveMatterId } = useWorkspace();
  const { milestones, contradictions, setMilestones } = useOps();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => limaToday());
  const items = milestones
    .filter((item) => item.matterId === activeMatter.id)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const issues = contradictions.filter((item) => item.matterId === activeMatter.id);

  function exportChronology() {
    const lines = items.map(
      (item) => `${item.date} | ${item.folio} | ${item.source} | ${item.title} | ${item.summary}`,
    );
    downloadText(`cronologia-${caseTag(activeMatter)}.txt`, lines.join("\n"), "text/plain;charset=utf-8");
  }

  return (
    <div className="grid min-w-0 lg:h-full lg:grid-cols-[1.3fr_0.7fr] lg:overflow-hidden">
      <section className="min-w-0 min-h-0 px-4 py-5 lg:overflow-y-auto lg:px-8 lg:py-6">
        <PageHeader
          title="Cronología"
          actions={
            <button type="button" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 " aria-label="Exportar cronología (.txt)" title="Exportar cronología (.txt)" onClick={exportChronology}>
<Download className="h-4 w-4" aria-hidden="true" />
</button>
          }
        />
        <label className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-sm text-ink-2">
          Caso
          <select
            value={activeMatter.id}
            onChange={(event) => setActiveMatterId(event.target.value)}
            className="min-w-0 max-w-full rounded-md border border-border bg-card px-2.5 py-1.5 text-sm text-ink"
          >
            {matters.map((matter) => (
              <option key={matter.id} value={matter.id}>
                {casePrimaryLabel(matter)} · {matter.representedParty}
              </option>
            ))}
          </select>
          <span className="font-mono text-[12px] text-ink-3">{activeMatter.code}</span>
        </label>

        <ol className="mt-5 space-y-0">
          {items.map((item) => (
            <li key={item.id} className="grid grid-cols-[76px_minmax(0,1fr)] gap-3 border-l border-border pb-5 pl-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-4 sm:pl-4">
              <p className="cite text-tinta">{item.date}</p>
              <article className="rounded-[12px] border border-border bg-card p-3">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="cite mt-1 text-tinta">
                  {item.source} · {item.folio}
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-2">{item.summary}</p>
              </article>
            </li>
          ))}
        </ol>

        <form
          className="mt-2 rounded-[12px] border border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) return;
            setMilestones([
              {
                id: `hit-${Date.now()}`,
                matterId: activeMatter.id,
                date,
                title,
                source: "Hito agregado",
                folio: "—",
                summary: title,
              },
              ...milestones,
            ]);
            setTitle("");
          }}
        >
          <h2 className="text-sm font-medium">Agregar hito</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="rounded-md border border-border px-3 py-2 text-sm" />
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Hecho o documento" className="min-w-0 flex-1 rounded-md border border-border px-3 py-2 text-sm" />
            <button type="submit" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
              Agregar
            </button>
          </div>
        </form>
      </section>

      <aside className="border-t border-border bg-card p-4 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <h2 className="text-sm font-medium">Contradicciones fácticas</h2>
        {issues.length === 0 ? (
          <p className="mt-3 text-sm text-ink-2">No hay contradicciones registradas para este caso.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {issues.map((item) => (
              <li key={item.id} className="rounded-md border border-risk-high-line bg-risk-high-soft p-3">
                <p className="text-sm font-medium text-risk-high">{item.title}</p>
                <p className="mt-2 text-xs leading-5">{item.left}</p>
                <p className="mt-1 text-xs leading-5">{item.right}</p>
                <p className="mt-2 text-xs text-ink-2">{item.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

"use client";

import { useState } from "react";
import { downloadText } from "@/lib/modules/timesheet";
import { useOps } from "@/lib/store/ops";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { caseTag } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

export function ChronologyView() {
  const { activeMatter } = useWorkspace();
  const { milestones, contradictions, setMilestones } = useOps();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2026-12-21");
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
    <div className="grid h-full min-w-0 overflow-y-auto lg:grid-cols-[1.3fr_0.7fr] lg:overflow-hidden">
      <section className="min-h-0 overflow-y-auto px-4 py-5 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl">Cronología del expediente</h1>
            <div className="mt-1">
              <CaseIdentity matter={activeMatter} />
            </div>
          </div>
          <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={exportChronology}>
            Exportar cronología
          </button>
        </div>

        <ol className="mt-6 space-y-0">
          {items.map((item) => (
            <li key={item.id} className="grid grid-cols-[88px_1fr] gap-4 border-l border-border pb-6 pl-4">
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

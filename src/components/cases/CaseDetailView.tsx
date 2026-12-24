"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { WordEditor } from "@/components/editor/WordEditor";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";
import type { CaseItemKind, Matter, MatterStatus } from "@/lib/types";

const groups: { kind: CaseItemKind; label: string }[] = [
  { kind: "escrito", label: "Escritos" },
  { kind: "jurisprudencia", label: "Jurisprudencia" },
  { kind: "literatura", label: "Literatura y doctrina" },
  { kind: "conversacion", label: "Conversaciones" },
  { kind: "minuta", label: "Minutas" },
  { kind: "cronologia", label: "Cronología" },
  { kind: "plazo", label: "Plazos" },
];

export function CaseDetailView({ caseId }: { caseId: string }) {
  const { cases, caseItems, saveCase, moveCaseItem, setActiveMatterId } = useWorkspace();
  const { deadlines, milestones } = useOps();
  const matter = cases.find((item) => item.id === caseId);
  const [draft, setDraft] = useState<Matter | null>(matter ?? null);
  const [openItem, setOpenItem] = useState<string | null>(null);
  if (matter && draft?.id !== matter.id) setDraft(matter);

  const items = useMemo(() => {
    const saved = caseItems.filter((item) => item.caseId === caseId);
    const live = [
      ...deadlines
        .filter((item) => item.matterId === caseId)
        .map((item) => ({
          id: item.id,
          caseId,
          kind: "plazo" as const,
          title: item.title,
          body: `${item.dueDate} · ${item.source}`,
          href: "/plazos",
          updatedAt: item.dueDate,
        })),
      ...milestones
        .filter((item) => item.matterId === caseId)
        .map((item) => ({
          id: item.id,
          caseId,
          kind: "cronologia" as const,
          title: item.title,
          body: `${item.date} · ${item.source} · ${item.folio}`,
          href: "/cronologia",
          updatedAt: item.date,
        })),
    ];
    const ids = new Set(saved.map((item) => item.id));
    return [...saved, ...live.filter((item) => !ids.has(item.id))];
  }, [caseItems, caseId, deadlines, milestones]);
  const open = items.find((item) => item.id === openItem) ?? null;

  if (!matter || !draft) {
    return (
      <div className="p-6">
        <p className="text-sm text-ink-2">No se encontró el caso.</p>
        <Link href="/casos" className="mt-3 inline-block text-sm text-primary-text underline">Volver a casos</Link>
      </div>
    );
  }

  function field<K extends keyof Matter>(key: K, value: Matter[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-6">
      <Link href="/casos" className="text-xs text-primary-text">Casos</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="cite text-tinta">{draft.code}</p>
          <h1 className="font-serif text-3xl">{draft.title}</h1>
        </div>
        <button
          type="button"
          className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
          onClick={() => {
            saveCase({ ...draft, updatedAt: new Date().toISOString().slice(0, 10) });
            setActiveMatterId(draft.id);
          }}
        >
          Guardar perfil
        </button>
      </div>

      <div className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2">
        {(
          [
            ["title", "Nombre del caso"],
            ["code", "Código / expediente"],
            ["area", "Materia"],
            ["client", "Cliente"],
            ["counterparty", "Contraparte"],
            ["forum", "Juzgado o entidad"],
            ["lawyer", "Abogado responsable"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="text-sm">
            {label}
            <input value={draft[key]} onChange={(event) => field(key, event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
          </label>
        ))}
        <label className="text-sm">
          Estado
          <select value={draft.status} onChange={(event) => field("status", event.target.value as MatterStatus)} className="mt-1 w-full rounded-md border border-border px-3 py-2">
            <option value="activo">Activo</option>
            <option value="en espera">En espera</option>
            <option value="cerrado">Cerrado</option>
          </select>
        </label>
        <label className="text-sm md:col-span-2">
          Descripción
          <textarea value={draft.description} onChange={(event) => field("description", event.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm md:col-span-2">
          Notas del caso
          <textarea value={draft.notes} onChange={(event) => field("notes", event.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" />
        </label>
      </div>

      <div className="mt-6 space-y-4">
        {groups.map((group) => {
          const rows = items.filter((item) => item.kind === group.kind);
          return (
            <section key={group.kind} className="rounded-[12px] border border-border bg-card">
              <h2 className="border-b border-border px-4 py-2 text-sm font-medium">{group.label}</h2>
              {rows.length === 0 ? (
                <p className="px-4 py-3 text-sm text-ink-2">Sin elementos.</p>
              ) : (
                <ul>
                  {rows.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 last:border-0">
                      <div>
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-ink-2">{item.body}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {caseItems.some((entry) => entry.id === item.id) && (
                          <select
                            aria-label={`Mover ${item.title}`}
                            value={item.caseId}
                            onChange={(event) => moveCaseItem(item.id, event.target.value)}
                            className="rounded border border-border px-2 py-1 text-xs"
                          >
                            {cases.map((entry) => (
                              <option key={entry.id} value={entry.id}>{entry.code}</option>
                            ))}
                          </select>
                        )}
                        {item.kind === "escrito" ? (
                          <button type="button" className="text-xs text-primary-text" onClick={() => setOpenItem(item.id)}>
                            Abrir en el editor
                          </button>
                        ) : (
                          <Link href={item.href} className="text-xs text-primary-text" onClick={() => setActiveMatterId(caseId)}>
                            Abrir
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {open && (
        <div className="mt-6 h-[70vh] overflow-hidden rounded-[12px] border border-border">
          <WordEditor docId={open.id} title={open.title} initialText={open.body} />
        </div>
      )}
    </div>
  );
}

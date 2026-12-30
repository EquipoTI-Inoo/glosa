"use client";

import { SquarePen, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { WordEditor } from "@/components/editor/WordEditor";
import { REPRESENTED_PARTIES, casePrimaryLabel } from "@/lib/cases/display";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";
import type { CaseNoteRecord } from "@/lib/db/types";
import type { CaseDocument, CaseItemKind, Matter, MatterStatus, RepresentedParty } from "@/lib/types";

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
  const { cases, clients, caseItems, saveCase, moveCaseItem, setActiveMatterId } = useWorkspace();
  const { deadlines, milestones } = useOps();
  const matter = cases.find((item) => item.id === caseId);
  const [draft, setDraft] = useState<Matter | null>(matter ?? null);
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [documents, setDocuments] = useState<CaseDocument[]>([]);
  const [caseNotes, setCaseNotes] = useState<CaseNoteRecord[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  if (matter && draft?.id !== matter.id) setDraft(matter);

  useEffect(() => {
    void fetch(`/api/cases/${encodeURIComponent(caseId)}`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as {
          case?: Matter;
          documents?: CaseDocument[];
          notes?: CaseNoteRecord[];
        };
        if (data.case) setDraft(data.case);
        setDocuments(data.documents ?? []);
        setCaseNotes(data.notes ?? []);
      })
      .catch(() => undefined);
  }, [caseId]);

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
    <div className="min-w-0 px-4 py-5 lg:px-8 lg:py-6">
      <Link href="/casos" className="text-xs text-primary-text">← Casos</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-[26px] leading-tight sm:text-[28px]">{draft.tag || draft.title}</h1>
          <div className="mt-1 flex min-w-0 items-center gap-2">
            {(() => {
              const owner = clients.find((client) => client.id === draft.clientId);
              return owner ? <ClientAvatar name={owner.name} logoAssetId={owner.logoAssetId} size="sm" /> : null;
            })()}
            <CaseIdentity matter={draft} />
          </div>
        </div>
        <button
          type="button"
          disabled={savingProfile}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          onClick={async () => {
            if (!draft.title.trim()) {
              setSaveError("El nombre del caso no puede quedar vacío.");
              return;
            }
            setSavingProfile(true);
            setSaveError(null);
            setSaveNotice(null);
            const res = await saveCase({ ...draft, updatedAt: new Date().toISOString().slice(0, 10) });
            setSavingProfile(false);
            if (!res.ok) {
              setSaveError(res.error || "No se pudo guardar el caso.");
              return;
            }
            if (res.saved) setDraft(res.saved);
            setActiveMatterId(draft.id);
            setSaveNotice("Perfil del caso guardado.");
          }}
        >
          {savingProfile ? "Guardando…" : "Guardar perfil"}
        </button>
      </div>
      {saveError && <p className="mt-2 text-sm text-alto">{saveError}</p>}
      {saveNotice && <p className="mt-2 text-sm text-bajo">{saveNotice}</p>}

      <div className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2">
        {(
          [
            ["tag", "Tag / nombre corto"],
            ["title", "Nombre del caso"],
            ["code", "Código / expediente"],
            ["area", "Materia"],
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
          Cliente
          <select
            value={draft.clientId}
            onChange={(event) => {
              const client = clients.find((item) => item.id === event.target.value);
              setDraft((current) =>
                current
                  ? { ...current, clientId: event.target.value, client: client?.name ?? current.client }
                  : current,
              );
            }}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            <option value="">Sin cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Parte representada
          <select
            value={draft.representedParty}
            onChange={(event) => field("representedParty", event.target.value as RepresentedParty)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            {REPRESENTED_PARTIES.map((party) => (
              <option key={party}>{party}</option>
            ))}
          </select>
        </label>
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

      <section className="mt-6 rounded-[12px] border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Archivos del caso</h2>
        <label className="mt-3 inline-block rounded-md border border-border px-3 py-2 text-sm">
          Subir archivo
          <input
            type="file"
            className="hidden"
            accept=".pdf,.docx,.doc,.txt,.md,.png,.jpg,.jpeg"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const form = new FormData();
              form.set("file", file);
              form.set("caseId", caseId);
              void fetch("/api/files", { method: "POST", body: form, credentials: "include" })
                .then(async (response) => {
                  const data = await response.json();
                  if (!response.ok) throw new Error(data.error || "No se pudo subir el archivo");
                  setDocuments((current) => [data.document, ...current]);
                  setFileError(null);
                })
                .catch((error: Error) => setFileError(error.message));
            }}
          />
        </label>
        {fileError && <p className="mt-2 text-sm text-alto">{fileError}</p>}
        <ul className="mt-3 space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate">{doc.originalName}</span>
              <div className="flex shrink-0 items-center gap-3">
                <a href={`/api/files/${doc.id}`} className="text-xs text-primary-text hover:underline">
                  Descargar
                </a>
                <button
                  type="button"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-alto" aria-label="Eliminar archivo" title="Eliminar archivo"
                  onClick={async () => {
                    const response = await fetch(`/api/files/${encodeURIComponent(doc.id)}`, {
                      method: "DELETE",
                      credentials: "include",
                    });
                    if (!response.ok) {
                      const data = (await response.json().catch(() => ({}))) as { error?: string };
                      setFileError(data.error || "No se pudo eliminar el archivo.");
                      return;
                    }
                    setDocuments((current) => current.filter((item) => item.id !== doc.id));
                  }}
                >
<Trash2 className="h-4 w-4" aria-hidden="true" />
</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-[12px] border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Notas y alertas del expediente ({caseNotes.length})</h2>
        {caseNotes.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">
            Aún no hay notas de agentes ni recortes de la extensión.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {caseNotes.map((note) => (
              <li key={note.id} className="rounded-md border border-border bg-surface p-3 text-sm">
                <p className="whitespace-pre-wrap text-ink">{note.body}</p>
                <p className="mt-1 text-xs text-ink-3">
                  {new Date(note.createdAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(() => {
        // Solo se dibujan las secciones con contenido; las vacías quedan en una línea.
        const filled = groups
          .map((group) => ({ group, rows: items.filter((item) => item.kind === group.kind) }))
          .filter(({ rows }) => rows.length > 0);
        const empty = groups.filter((group) => !items.some((item) => item.kind === group.kind));
        return (
          <div className="mt-6 space-y-4">
            {filled.map(({ group, rows }) => (
              <section key={group.kind} className="rounded-[12px] border border-border bg-card">
                <h2 className="border-b border-border px-4 py-2 text-sm font-medium">
                  {group.label} <span className="font-normal text-ink-3">({rows.length})</span>
                </h2>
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
                              <option key={entry.id} value={entry.id}>{casePrimaryLabel(entry)}</option>
                            ))}
                          </select>
                        )}
                        {item.kind === "escrito" ? (
                          <button type="button" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-primary-text" aria-label="Abrir en el editor" title="Abrir en el editor" onClick={() => setOpenItem(item.id)}>
<SquarePen className="h-4 w-4" aria-hidden="true" />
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
              </section>
            ))}
            {empty.length > 0 && (
              <p className="rounded-[12px] border border-dashed border-border px-4 py-3 text-sm text-ink-2">
                {filled.length === 0
                  ? "Aún no hay piezas en este caso. Guarda aquí escritos, jurisprudencia o conversaciones desde el chat, el redactor o el revisor."
                  : `Sin elementos aún: ${empty.map((group) => group.label).join(" · ")}.`}
              </p>
            )}
          </div>
        );
      })()}

      {open && (
        <div className="mt-6 h-[70vh] overflow-hidden rounded-[12px] border border-border">
          <WordEditor docId={open.id} title={open.title} initialText={open.body} matterId={caseId} />
        </div>
      )}
    </div>
  );
}

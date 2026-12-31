"use client";

import { Clock, FileText, Save, Scale, SquarePen, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { WordEditor } from "@/components/editor/WordEditor";
import { EmptyState } from "@/components/ui/EmptyState";
import { QuickActions } from "@/components/ui/QuickActions";
import { StatusText } from "@/components/ui/StatusText";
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

function statusTone(status: MatterStatus) {
  if (status === "activo") return "low" as const;
  if (status === "en espera") return "medium" as const;
  return "muted" as const;
}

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
  const [tab, setTab] = useState<"perfil" | "actividad" | "documentos">("perfil");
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

  async function onSaveProfile() {
    if (!draft?.title.trim()) {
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
  }

  const owner = clients.find((client) => client.id === draft.clientId);
  const filled = groups
    .map((group) => ({ group, rows: items.filter((item) => item.kind === group.kind) }))
    .filter(({ rows }) => rows.length > 0);
  const empty = groups.filter((group) => !items.some((item) => item.kind === group.kind));

  return (
    <div className="lx-record">
      <aside className="lx-card min-w-0 p-6">
        <Link href="/casos" className="text-sm text-primary-text">← Casos</Link>
        <h1 className="lx-record-name mt-4 break-words">{draft.tag || draft.title}</h1>
        <div className="mt-2 flex min-w-0 items-center gap-2">
          {owner ? <ClientAvatar name={owner.name} logoAssetId={owner.logoAssetId} size="sm" /> : null}
          <CaseIdentity matter={draft} />
        </div>
        <p className="mt-3">
          <StatusText tone={statusTone(draft.status)}>{draft.status === "en espera" ? "En espera" : draft.status === "cerrado" ? "Cerrado" : "Activo"}</StatusText>
        </p>
        <QuickActions
          className="mt-4"
          actions={[
            { id: "guardar", label: savingProfile ? "Guardando" : "Guardar", icon: <Save size={16} strokeWidth={1.5} />, onClick: () => void onSaveProfile() },
            { id: "redactar", label: "Redactar", icon: <FileText size={16} strokeWidth={1.5} />, href: "/redactor" },
            { id: "plazos", label: "Plazos", icon: <Clock size={16} strokeWidth={1.5} />, href: "/plazos" },
            { id: "juris", label: "Normas", icon: <Scale size={16} strokeWidth={1.5} />, href: "/jurisprudencia" },
          ]}
        />
        {saveError && <p className="mt-3 text-sm text-alto">{saveError}</p>}
        {saveNotice && <p className="mt-3 text-sm text-bajo">{saveNotice}</p>}
        <dl className="mt-6 space-y-3 text-sm">
          <div>
            <dt className="lx-help">Expediente</dt>
            <dd className="font-mono">{draft.code || "Sin código"}</dd>
          </div>
          <div>
            <dt className="lx-help">Materia</dt>
            <dd>{draft.area || "Sin materia"}</dd>
          </div>
          <div>
            <dt className="lx-help">Juzgado o entidad</dt>
            <dd>{draft.forum || "Sin juzgado"}</dd>
          </div>
          <div>
            <dt className="lx-help">Contraparte</dt>
            <dd>{draft.counterparty || "Sin contraparte"}</dd>
          </div>
          <div>
            <dt className="lx-help">Abogado responsable</dt>
            <dd>{draft.lawyer || "Sin asignar"}</dd>
          </div>
        </dl>
      </aside>

      <section className="lx-card min-w-0">
        <div className="lx-tabs px-2" role="tablist" aria-label="Ficha del caso">
          <button type="button" role="tab" aria-selected={tab === "perfil"} className="lx-tab" onClick={() => setTab("perfil")}>Perfil</button>
          <button type="button" role="tab" aria-selected={tab === "actividad"} className="lx-tab" onClick={() => setTab("actividad")}>Actividad</button>
          <button type="button" role="tab" aria-selected={tab === "documentos"} className="lx-tab" onClick={() => setTab("documentos")}>Documentos</button>
        </div>

        {tab === "perfil" && (
          <div className="grid gap-4 p-6 md:grid-cols-2">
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
              <label key={key} className="lx-label">
                {label}
                <input value={draft[key]} onChange={(event) => field(key, event.target.value)} className="lx-input mt-1" />
              </label>
            ))}
            <label className="lx-label">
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
                className="lx-select mt-1"
              >
                <option value="">Sin cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="lx-label">
              Parte representada
              <select
                value={draft.representedParty}
                onChange={(event) => field("representedParty", event.target.value as RepresentedParty)}
                className="lx-select mt-1"
              >
                {REPRESENTED_PARTIES.map((party) => (
                  <option key={party}>{party}</option>
                ))}
              </select>
            </label>
            <label className="lx-label">
              Estado
              <select value={draft.status} onChange={(event) => field("status", event.target.value as MatterStatus)} className="lx-select mt-1">
                <option value="activo">Activo</option>
                <option value="en espera">En espera</option>
                <option value="cerrado">Cerrado</option>
              </select>
            </label>
            <label className="lx-label md:col-span-2">
              Descripción
              <textarea value={draft.description} onChange={(event) => field("description", event.target.value)} className="lx-textarea mt-1" />
            </label>
            <label className="lx-label md:col-span-2">
              Notas del caso
              <textarea value={draft.notes} onChange={(event) => field("notes", event.target.value)} className="lx-textarea mt-1" />
            </label>
            <div className="md:col-span-2">
              <button type="button" disabled={savingProfile} className="lx-btn lx-btn-primary" onClick={() => void onSaveProfile()}>
                {savingProfile ? "Guardando…" : "Guardar perfil"}
              </button>
            </div>
          </div>
        )}

        {tab === "actividad" && (
          <div className="space-y-4 p-6">
            <section>
              <h2 className="text-[16px] font-medium">Notas y alertas del expediente ({caseNotes.length})</h2>
              {caseNotes.length === 0 ? (
                <p className="lx-help mt-2">Aún no hay notas de agentes ni recortes de la extensión.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {caseNotes.map((note) => (
                    <li key={note.id} className="rounded-[8px] border border-border bg-surface-2 p-3 text-sm">
                      <p className="whitespace-pre-wrap text-ink">{note.body}</p>
                      <p className="mt-1 text-xs text-ink-3">
                        {new Date(note.createdAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {filled.map(({ group, rows }) => (
              <section key={group.kind} className="rounded-[8px] border border-border">
                <h2 className="border-b border-border px-4 py-2 text-sm font-medium">
                  {group.label} <span className="font-normal text-ink-3">({rows.length})</span>
                </h2>
                <ul>
                  {rows.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 last:border-0 hover:bg-[var(--row-hover)]">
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
                            className="lx-select h-8 w-auto"
                          >
                            {cases.map((entry) => (
                              <option key={entry.id} value={entry.id}>{casePrimaryLabel(entry)}</option>
                            ))}
                          </select>
                        )}
                        {item.kind === "escrito" ? (
                          <button type="button" className="lx-icon-btn text-primary-text" aria-label="Abrir en el editor" title="Abrir en el editor" onClick={() => setOpenItem(item.id)}>
                            <SquarePen className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        ) : (
                          <Link href={item.href} className="text-sm text-primary-text" onClick={() => setActiveMatterId(caseId)}>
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
              <EmptyState title={filled.length === 0 ? "Sin piezas en este caso" : "Sin elementos aún"}>
                {filled.length === 0
                  ? "Guarda aquí escritos, jurisprudencia o conversaciones desde el chat, el redactor o el revisor."
                  : empty.map((group) => group.label).join(" · ")}
              </EmptyState>
            )}
            {open && (
              <div className="h-[70vh] overflow-hidden rounded-[8px] border border-border">
                <WordEditor docId={open.id} title={open.title} initialText={open.body} matterId={caseId} />
              </div>
            )}
          </div>
        )}

        {tab === "documentos" && (
          <div className="p-6">
            <h2 className="text-[16px] font-medium">Archivos del caso</h2>
            <label className="lx-btn lx-btn-secondary mt-3 inline-flex cursor-pointer">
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
            {documents.length === 0 ? (
              <EmptyState className="mt-4" title="Sin archivos">Aún no hay documentos adjuntos a este caso.</EmptyState>
            ) : (
              <ul className="mt-3">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-2 border-b border-border py-2 text-sm last:border-0 hover:bg-[var(--row-hover)]">
                    <span className="truncate">{doc.originalName}</span>
                    <div className="flex shrink-0 items-center gap-3">
                      <a href={`/api/files/${doc.id}`} className="text-sm text-primary-text hover:underline">
                        Descargar
                      </a>
                      <button
                        type="button"
                        className="lx-icon-btn text-alto"
                        aria-label="Eliminar archivo"
                        title="Eliminar archivo"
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
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <aside className="min-w-0 space-y-4">
        <section className="lx-card p-6">
          <h2 className="text-[16px] font-medium">Cliente</h2>
          {owner ? (
            <Link href={`/clientes/${owner.id}`} className="mt-3 flex min-w-0 items-center gap-3 hover:underline">
              <ClientAvatar name={owner.name} logoAssetId={owner.logoAssetId} size="md" decorative />
              <span className="min-w-0">
                <span className="block break-words text-sm font-medium">{owner.name}</span>
                <span className="lx-help block">{owner.taxId || "Sin RUC/DNI"}</span>
              </span>
            </Link>
          ) : (
            <p className="lx-help mt-2">Este caso no tiene cliente vinculado.</p>
          )}
        </section>
        <section className="lx-card p-6">
          <h2 className="text-[16px] font-medium">
            Documentos <span className="font-normal text-ink-3">({documents.length})</span>
          </h2>
          {documents.length === 0 ? (
            <p className="lx-help mt-2">Los archivos del caso aparecen aquí y en la pestaña Documentos.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {documents.slice(0, 6).map((doc) => (
                <li key={doc.id} className="truncate text-sm">
                  <a href={`/api/files/${doc.id}`} className="text-primary-text hover:underline">{doc.originalName}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="lx-card p-6">
          <h2 className="text-[16px] font-medium">
            Plazos <span className="font-normal text-ink-3">({deadlines.filter((item) => item.matterId === caseId).length})</span>
          </h2>
          <ul className="mt-3 space-y-2">
            {deadlines.filter((item) => item.matterId === caseId).slice(0, 5).map((item) => (
              <li key={item.id} className="text-sm">
                <p className="font-medium">{item.title}</p>
                <p className="lx-help">{item.dueDate}</p>
              </li>
            ))}
          </ul>
          {deadlines.filter((item) => item.matterId === caseId).length === 0 && (
            <p className="lx-help mt-2">No hay plazos vinculados a este expediente.</p>
          )}
          <Link href="/plazos" className="mt-3 inline-block text-sm text-primary-text" onClick={() => setActiveMatterId(caseId)}>
            Ver radar de plazos
          </Link>
        </section>
      </aside>
    </div>
  );
}

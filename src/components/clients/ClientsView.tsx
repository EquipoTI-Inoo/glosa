"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { clientSearchHaystack } from "@/lib/cases/display";
import { syncFromServer, useWorkspace, workspaceSync } from "@/lib/store/workspace";
import { MasonryList } from "@/components/ui/MasonryList";
import { LoadError, SkeletonRows } from "@/components/ui/LoadState";
import { EmptyState } from "@/components/ui/EmptyState";
import { compactErrors, emailError, hasErrors, phoneError, requiredText, taxIdError, type FieldErrors } from "@/lib/forms/validate";
import type { Client, ClientKind } from "@/lib/types";

export function ClientsView() {
  const { clients, cases, saveClient } = useWorkspace();
  const workspaceStatus = workspaceSync.useStatus();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"tabla" | "tarjetas">("tabla");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors<"name" | "taxId" | "email" | "phone">>({});
  const [draft, setDraft] = useState({
    name: "",
    taxId: "",
    kind: "Persona Jurídica" as ClientKind,
    contact: "",
    email: "",
    phone: "",
    notes: "",
  });

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((client) => clientSearchHaystack(client).includes(q));
  }, [clients, query]);

  async function createClient() {
    const next = compactErrors<"name" | "taxId" | "email" | "phone">({
      name: requiredText(draft.name, "Ingresa la razón social o el nombre."),
      taxId: draft.taxId.trim() ? taxIdError(draft.taxId, draft.kind === "Persona Natural" ? "dni" : "ruc") : null,
      email: emailError(draft.email),
      phone: phoneError(draft.phone),
    });
    setErrors(next);
    if (hasErrors(next)) return;
    setSaving(true);
    setSaveError(null);
    const client: Client = {
      id: `cli-${Date.now()}`,
      name: draft.name.trim(),
      taxId: draft.taxId.trim(),
      kind: draft.kind,
      contact: draft.contact.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      notes: draft.notes.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const res = await saveClient(client);
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error || "No se pudo guardar el cliente en el servidor.");
      return;
    }
    setCreating(false);
    setDraft({ name: "", taxId: "", kind: "Persona Jurídica", contact: "", email: "", phone: "", notes: "" });
  }

  return (
    <Page>
      <PageHeader
        title="Clientes"
        actions={
          <button type="button" className="lx-btn lx-btn-primary" onClick={() => setCreating(true)}>
            Nuevo cliente
          </button>
        }
      />

      <div className="lx-tabs mt-4" role="tablist" aria-label="Vistas de clientes">
        <button type="button" role="tab" aria-selected={view === "tabla"} className="lx-tab" onClick={() => setView("tabla")}>Todos los clientes</button>
        <button type="button" role="tab" aria-selected={view === "tarjetas"} className="lx-tab" onClick={() => setView("tarjetas")}>Tarjetas</button>
      </div>

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar ( / )"
        aria-label="Buscar cliente"
        className="lx-input mt-4 max-w-md"
      />

      {creating && (
        <form
          noValidate
          className="lx-card mt-4 grid gap-4 p-6 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void createClient();
          }}
        >
          {saveError && <p className="text-xs text-alto md:col-span-2">{saveError}</p>}
          <label className="text-sm">
            Razón social o nombre *
            <input value={draft.name} aria-invalid={Boolean(errors.name) || undefined} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="lx-input mt-1" />
            {errors.name && <span className="mt-1 block text-xs text-alto">{errors.name}</span>}
          </label>
          <label className="text-sm">
            RUC / DNI
            <input value={draft.taxId} onChange={(event) => setDraft({ ...draft, taxId: event.target.value })} aria-invalid={Boolean(errors.taxId) || undefined} className="lx-input mt-1" />
            {errors.taxId && <span className="mt-1 block text-xs text-alto">{errors.taxId}</span>}
          </label>
          <label className="text-sm">
            Tipo
            <select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as ClientKind })} className="lx-select mt-1">
              <option>Persona Jurídica</option>
              <option>Persona Natural</option>
            </select>
          </label>
          <label className="text-sm">
            Contacto
            <input value={draft.contact} onChange={(event) => setDraft({ ...draft, contact: event.target.value })} className="lx-input mt-1" />
          </label>
          <label className="text-sm">
            Correo
            <input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} aria-invalid={Boolean(errors.email) || undefined} className="lx-input mt-1" />
            {errors.email && <span className="mt-1 block text-xs text-alto">{errors.email}</span>}
          </label>
          <label className="text-sm">
            Teléfono
            <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} aria-invalid={Boolean(errors.phone) || undefined} className="lx-input mt-1" />
            {errors.phone && <span className="mt-1 block text-xs text-alto">{errors.phone}</span>}
          </label>
          <label className="text-sm md:col-span-2">
            Notas
            <textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} className="lx-textarea mt-1" />
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" disabled={saving} className="lx-btn lx-btn-primary">
              {saving ? "Guardando…" : "Guardar cliente"}
            </button>
            <button type="button" className="lx-btn lx-btn-secondary" onClick={() => setCreating(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {!clients.length ? (
        workspaceStatus === "loading" ? (
          <SkeletonRows className="mt-5" count={3} label="Cargando clientes…" />
        ) : workspaceStatus === "error" ? (
          <LoadError className="mt-5" message="No se pudieron cargar los clientes." onRetry={() => { workspaceSync.set("loading"); void syncFromServer(); }} />
        ) : (
          <EmptyState className="mt-5" title="Aún no hay clientes">Registre el primero con «Nuevo cliente».</EmptyState>
        )
      ) : null}
      {clients.length > 0 && visible.length === 0 ? (
        <EmptyState className="mt-5" title="Ningún cliente coincide" actions={<button type="button" className="lx-btn lx-btn-secondary" onClick={() => setQuery("")}>Limpiar búsqueda</button>}>
          No hay resultados para «{query.trim()}».
        </EmptyState>
      ) : null}
      {view === "tabla" && visible.length > 0 ? (
        <div className="lx-table-wrap mt-4 hidden md:block">
          <table className="lx-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>RUC / DNI</th>
                <th>Contacto</th>
                <th>Correo</th>
                <th>Casos</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((client) => {
                const linked = cases.filter((matter) => matter.clientId === client.id);
                return (
                  <tr key={client.id}>
                    <td>
                      <Link href={`/clientes/${client.id}`} className="font-medium text-primary-text hover:underline">{client.name}</Link>
                    </td>
                    <td>{client.kind}</td>
                    <td className="font-mono text-[13px]">{client.taxId || "—"}</td>
                    <td>{client.contact || "—"}</td>
                    <td>{client.email || "—"}</td>
                    <td>{linked.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-border px-3 py-2 text-sm text-ink-3">{visible.length} {visible.length === 1 ? "cliente" : "clientes"}</p>
        </div>
      ) : null}
      <div className={view === "tabla" ? "md:hidden" : undefined}>
      <MasonryList>
        {visible.map((client) => {
          const linked = cases.filter((matter) => matter.clientId === client.id);
          return (
            <li key={client.id} className="min-w-0">
              <Link href={`/clientes/${client.id}`} className="lx-card block min-w-0 max-w-full p-4 [overflow-wrap:anywhere] hover:bg-surface-2">
                <div className="flex min-w-0 items-start gap-3">
                  <ClientAvatar name={client.name} logoAssetId={client.logoAssetId} size="md" decorative />
                  <div className="min-w-0">
                    <p className="text-xs text-ink-3">{client.kind}</p>
                    <h2 className="mt-1 break-words text-[16px] font-medium leading-6">{client.name}</h2>
                  </div>
                </div>
                <p className="mt-1 font-mono text-xs text-ink-3">{client.taxId || "Sin RUC/DNI"}</p>
                <p className="mt-2 text-sm text-ink-2">{client.contact || "Sin contacto"} · {client.email || "Sin correo"}</p>
                <p className="mt-3 text-xs text-ink-3">
                  {linked.length} {linked.length === 1 ? "caso" : "casos"}
                </p>
                <div className="mt-2 space-y-1">
                  {linked.slice(0, 2).map((matter) => (
                    <CaseIdentity key={matter.id} matter={matter} compact />
                  ))}
                </div>
              </Link>
            </li>
          );
        })}
      </MasonryList>
      </div>
    </Page>
  );
}

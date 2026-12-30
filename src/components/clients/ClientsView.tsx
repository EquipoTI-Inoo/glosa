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
import { compactErrors, emailError, hasErrors, phoneError, requiredText, taxIdError, type FieldErrors } from "@/lib/forms/validate";
import type { Client, ClientKind } from "@/lib/types";

export function ClientsView() {
  const { clients, cases, saveClient } = useWorkspace();
  const workspaceStatus = workspaceSync.useStatus();
  const [query, setQuery] = useState("");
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
          <button type="button" className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground" onClick={() => setCreating(true)}>
            Nuevo cliente
          </button>
        }
      />

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar por nombre, RUC, DNI, contacto o correo"
        aria-label="Buscar cliente"
        className="mt-4 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
      />

      {creating && (
        <form
          noValidate
          className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void createClient();
          }}
        >
          {saveError && <p className="text-xs text-alto md:col-span-2">{saveError}</p>}
          <label className="text-sm">
            Razón social o nombre *
            <input value={draft.name} aria-invalid={Boolean(errors.name) || undefined} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {errors.name && <span className="mt-1 block text-xs text-alto">{errors.name}</span>}
          </label>
          <label className="text-sm">
            RUC / DNI
            <input value={draft.taxId} onChange={(event) => setDraft({ ...draft, taxId: event.target.value })} aria-invalid={Boolean(errors.taxId) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {errors.taxId && <span className="mt-1 block text-xs text-alto">{errors.taxId}</span>}
          </label>
          <label className="text-sm">
            Tipo
            <select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as ClientKind })} className="mt-1 w-full rounded-md border border-border px-3 py-2">
              <option>Persona Jurídica</option>
              <option>Persona Natural</option>
            </select>
          </label>
          <label className="text-sm">
            Contacto
            <input value={draft.contact} onChange={(event) => setDraft({ ...draft, contact: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <label className="text-sm">
            Correo
            <input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} aria-invalid={Boolean(errors.email) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {errors.email && <span className="mt-1 block text-xs text-alto">{errors.email}</span>}
          </label>
          <label className="text-sm">
            Teléfono
            <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} aria-invalid={Boolean(errors.phone) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {errors.phone && <span className="mt-1 block text-xs text-alto">{errors.phone}</span>}
          </label>
          <label className="text-sm md:col-span-2">
            Notas
            <textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" disabled={saving} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-60">
              {saving ? "Guardando…" : "Guardar cliente"}
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setCreating(false)}>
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
          <p className="mt-5 rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-ink-3">Aún no hay clientes registrados.</p>
        )
      ) : null}
      <MasonryList>
        {visible.map((client) => {
          const linked = cases.filter((matter) => matter.clientId === client.id);
          return (
            <li key={client.id} className="min-w-0">
              <Link href={`/clientes/${client.id}`} className="block min-w-0 max-w-full rounded-[12px] [overflow-wrap:anywhere] border border-border bg-card p-4 hover:bg-surface-2">
                <div className="flex min-w-0 items-start gap-3">
                  <ClientAvatar name={client.name} logoAssetId={client.logoAssetId} size="md" decorative />
                  <div className="min-w-0">
                    <p className="text-xs text-ink-3">{client.kind}</p>
                    <h2 className="mt-1 break-words font-serif text-xl leading-snug">{client.name}</h2>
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
    </Page>
  );
}

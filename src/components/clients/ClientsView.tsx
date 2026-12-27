"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { clientSearchHaystack } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import type { Client, ClientKind } from "@/lib/types";

export function ClientsView() {
  const { clients, cases, saveClient } = useWorkspace();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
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

  function createClient() {
    if (!draft.name.trim()) return;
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
    saveClient(client);
    setCreating(false);
    setDraft({ name: "", taxId: "", kind: "Persona Jurídica", contact: "", email: "", phone: "", notes: "" });
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Estudio</p>
          <h1 className="mt-1 font-serif text-3xl">Clientes</h1>
          <p className="mt-1 text-sm text-ink-2">Personas naturales y jurídicas, con sus casos vinculados.</p>
        </div>
        <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => setCreating(true)}>
          Nuevo cliente
        </button>
      </div>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar por nombre, RUC, DNI, contacto o correo"
        className="mt-4 w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
      />

      {creating && (
        <div className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2">
          <label className="text-sm">
            Razón social o nombre
            <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <label className="text-sm">
            RUC / DNI
            <input value={draft.taxId} onChange={(event) => setDraft({ ...draft, taxId: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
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
            <input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <label className="text-sm">
            Teléfono
            <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <label className="text-sm md:col-span-2">
            Notas
            <textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" />
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={createClient}>
              Guardar cliente
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setCreating(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <ul className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((client) => {
          const linked = cases.filter((matter) => matter.clientId === client.id);
          return (
            <li key={client.id}>
              <Link href={`/clientes/${client.id}`} className="block rounded-[12px] border border-border bg-card p-4 hover:bg-surface-2">
                <p className="text-xs text-ink-3">{client.kind}</p>
                <h2 className="mt-1 font-serif text-xl leading-snug">{client.name}</h2>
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
      </ul>
    </div>
  );
}

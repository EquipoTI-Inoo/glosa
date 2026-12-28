"use client";

import Link from "next/link";
import { useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { useWorkspace } from "@/lib/store/workspace";
import type { Client, ClientKind } from "@/lib/types";

export function ClientDetailView({ clientId }: { clientId: string }) {
  const { clients, cases, saveClient, setActiveMatterId } = useWorkspace();
  const client = clients.find((item) => item.id === clientId);
  const [draft, setDraft] = useState<Client | null>(client ?? null);
  if (client && draft?.id !== client.id) setDraft(client);

  if (!client || !draft) {
    return (
      <div className="p-6">
        <p className="text-sm text-ink-2">No se encontró el cliente.</p>
        <Link href="/clientes" className="mt-3 inline-block text-sm text-primary-text underline">
          Volver a clientes
        </Link>
      </div>
    );
  }

  const linked = cases.filter((matter) => matter.clientId === client.id);

  function field<K extends keyof Client>(key: K, value: Client[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  return (
    <div className="min-w-0 px-4 py-5 lg:px-8 lg:py-6">
      <Link href="/clientes" className="text-xs text-primary-text">
        ← Clientes
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-[26px] leading-tight sm:text-[28px]">{draft.name}</h1>
          <p className="mt-1 text-xs text-ink-3">
            {draft.kind} · <span className="font-mono">{draft.taxId || "Sin RUC/DNI"}</span>
          </p>
        </div>
        <button
          type="button"
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          onClick={() => saveClient({ ...draft, updatedAt: new Date().toISOString().slice(0, 10) })}
        >
          Guardar cliente
        </button>
      </div>

      <div className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2">
        <label className="text-sm">
          Razón social o nombre
          <input value={draft.name} onChange={(event) => field("name", event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          RUC / DNI
          <input value={draft.taxId} onChange={(event) => field("taxId", event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          Tipo
          <select value={draft.kind} onChange={(event) => field("kind", event.target.value as ClientKind)} className="mt-1 w-full rounded-md border border-border px-3 py-2">
            <option>Persona Jurídica</option>
            <option>Persona Natural</option>
          </select>
        </label>
        <label className="text-sm">
          Contacto
          <input value={draft.contact} onChange={(event) => field("contact", event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          Correo
          <input value={draft.email} onChange={(event) => field("email", event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          Teléfono
          <input value={draft.phone} onChange={(event) => field("phone", event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm md:col-span-2">
          Notas
          <textarea value={draft.notes} onChange={(event) => field("notes", event.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2" />
        </label>
      </div>

      <section className="mt-6 rounded-[12px] border border-border bg-card">
        <h2 className="border-b border-border px-4 py-2 text-sm font-medium">Casos del cliente</h2>
        {linked.length === 0 ? (
          <p className="px-4 py-3 text-sm text-ink-2">Este cliente aún no tiene casos.</p>
        ) : (
          <ul>
            {linked.map((matter) => (
              <li key={matter.id} className="border-b border-border px-4 py-3 last:border-0">
                <Link href={`/casos/${matter.id}`} onClick={() => setActiveMatterId(matter.id)} className="block hover:underline">
                  <CaseIdentity matter={matter} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

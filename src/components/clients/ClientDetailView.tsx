"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { LogoUploader } from "@/components/identidad/LogoUploader";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { compactErrors, emailError, hasErrors, phoneError, requiredText, taxIdError, type FieldErrors } from "@/lib/forms/validate";
import { syncFromServer, useWorkspace } from "@/lib/store/workspace";
import type { Client, ClientKind } from "@/lib/types";

export function ClientDetailView({ clientId }: { clientId: string }) {
  const { clients, cases, saveClient, setActiveMatterId } = useWorkspace();
  const client = clients.find((item) => item.id === clientId);
  const [draft, setDraft] = useState<Client | null>(client ?? null);
  const [errors, setErrors] = useState<FieldErrors<"name" | "taxId" | "email" | "phone">>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  if (client && draft?.id !== client.id) setDraft(client);

  useEffect(() => {
    void fetch(`/api/clients/${encodeURIComponent(clientId)}`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { client?: Client };
        if (data.client) setDraft(data.client);
      })
      .catch(() => undefined);
  }, [clientId]);

  if (!client && !draft) {
    return (
      <div className="p-6">
        <p className="text-sm text-ink-2">No se encontró el cliente.</p>
        <Link href="/clientes" className="mt-3 inline-block text-sm text-primary-text underline">
          Volver a clientes
        </Link>
      </div>
    );
  }

  const activeDraft = draft!;
  const linked = cases.filter((matter) => matter.clientId === activeDraft.id);

  function field<K extends keyof Client>(key: K, value: Client[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function onSave() {
    const nextErrors = compactErrors<"name" | "taxId" | "email" | "phone">({
      name: requiredText(activeDraft.name, "Ingresa la razón social o el nombre."),
      taxId: activeDraft.taxId.trim()
        ? taxIdError(activeDraft.taxId, activeDraft.kind === "Persona Natural" ? "dni" : "ruc")
        : null,
      email: emailError(activeDraft.email),
      phone: phoneError(activeDraft.phone),
    });
    setErrors(nextErrors);
    setSaveError(null);
    setSaveNotice(null);
    if (hasErrors(nextErrors)) return;

    setSaving(true);
    const res = await saveClient({
      ...activeDraft,
      name: activeDraft.name.trim(),
      taxId: activeDraft.taxId.trim(),
      email: activeDraft.email.trim(),
      phone: activeDraft.phone.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error || "No se pudo guardar el cliente.");
      return;
    }
    if (res.saved) setDraft(res.saved);
    setSaveNotice("Datos del cliente actualizados.");
  }

  return (
    <div className="min-w-0 px-4 py-5 lg:px-8 lg:py-6">
      <Link href="/clientes" className="text-xs text-primary-text">
        ← Clientes
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ClientAvatar name={activeDraft.name} logoAssetId={activeDraft.logoAssetId ?? client?.logoAssetId ?? null} size="lg" decorative />
          <div className="min-w-0">
          <h1 className="break-words font-serif text-[26px] leading-tight sm:text-[28px]">{activeDraft.name}</h1>
          <p className="mt-1 text-xs text-ink-3">
            {activeDraft.kind} · <span className="font-mono">{activeDraft.taxId || "Sin RUC/DNI"}</span>
          </p>
          </div>
        </div>
        <button
          type="button"
          disabled={saving}
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          onClick={() => void onSave()}
        >
          {saving ? "Guardando…" : "Guardar cliente"}
        </button>
      </div>
      {saveError && <p className="mt-2 text-sm text-alto">{saveError}</p>}
      {saveNotice && <p className="mt-2 text-sm text-bajo">{saveNotice}</p>}

      <section aria-label="Logo del cliente" className="mt-4 rounded-[12px] border border-border bg-card p-4">
        <LogoUploader
          name={activeDraft.name}
          logoAssetId={activeDraft.logoAssetId ?? client?.logoAssetId ?? null}
          canEdit
          uploadUrl={`/api/clients/${encodeURIComponent(activeDraft.id)}/logo`}
          label="Logo del cliente"
          variant="wide"
          onChanged={(assetId) => {
            setDraft((current) => (current ? { ...current, logoAssetId: assetId } : current));
            void syncFromServer();
          }}
        />
      </section>

      <div className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2">
        <label className="text-sm">
          Razón social o nombre *
          <input
            value={activeDraft.name}
            aria-invalid={Boolean(errors.name) || undefined}
            onChange={(event) => field("name", event.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
          {errors.name && <span className="mt-1 block text-xs text-alto">{errors.name}</span>}
        </label>
        <label className="text-sm">
          RUC / DNI
          <input
            value={activeDraft.taxId}
            aria-invalid={Boolean(errors.taxId) || undefined}
            onChange={(event) => field("taxId", event.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
          {errors.taxId && <span className="mt-1 block text-xs text-alto">{errors.taxId}</span>}
        </label>
        <label className="text-sm">
          Tipo
          <select
            value={activeDraft.kind}
            onChange={(event) => field("kind", event.target.value as ClientKind)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          >
            <option>Persona Jurídica</option>
            <option>Persona Natural</option>
          </select>
        </label>
        <label className="text-sm">
          Contacto
          <input
            value={activeDraft.contact}
            onChange={(event) => field("contact", event.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Correo
          <input
            value={activeDraft.email}
            aria-invalid={Boolean(errors.email) || undefined}
            onChange={(event) => field("email", event.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
          {errors.email && <span className="mt-1 block text-xs text-alto">{errors.email}</span>}
        </label>
        <label className="text-sm">
          Teléfono
          <input
            value={activeDraft.phone}
            aria-invalid={Boolean(errors.phone) || undefined}
            onChange={(event) => field("phone", event.target.value)}
            className="mt-1 w-full rounded-md border border-border px-3 py-2"
          />
          {errors.phone && <span className="mt-1 block text-xs text-alto">{errors.phone}</span>}
        </label>
        <label className="text-sm md:col-span-2">
          Notas
          <textarea
            value={activeDraft.notes}
            onChange={(event) => field("notes", event.target.value)}
            className="mt-1 min-h-20 w-full rounded-md border border-border px-3 py-2"
          />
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

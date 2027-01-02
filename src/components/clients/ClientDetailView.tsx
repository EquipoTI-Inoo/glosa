"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Briefcase, Mail, Phone, Save } from "lucide-react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { LogoUploader } from "@/components/identidad/LogoUploader";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { QuickActions } from "@/components/ui/QuickActions";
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
  const [tab, setTab] = useState<"datos" | "notas">("datos");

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
    <div className="lx-record">
      <aside className="lx-card min-w-0 p-6">
        <Link href="/clientes" className="text-sm text-primary-text">
          ← Clientes
        </Link>
        <div className="mt-4 flex min-w-0 items-start gap-3">
          <ClientAvatar name={activeDraft.name} logoAssetId={activeDraft.logoAssetId ?? client?.logoAssetId ?? null} size="lg" decorative />
          <div className="min-w-0">
            <h1 className="lx-record-name break-words">{activeDraft.name}</h1>
            <p className="lx-help mt-1">
              {activeDraft.kind} · <span className="font-mono">{activeDraft.taxId || "Sin RUC/DNI"}</span>
            </p>
          </div>
        </div>
        <QuickActions
          className="mt-4"
          actions={[
            {
              id: "guardar",
              label: saving ? "Guardando" : "Guardar",
              icon: <Save size={16} strokeWidth={1.5} />,
              onClick: () => void onSave(),
            },
            {
              id: "casos",
              label: "Casos",
              icon: <Briefcase size={16} strokeWidth={1.5} />,
              href: "/casos",
            },
            ...(activeDraft.email
              ? [{ id: "correo", label: "Correo", icon: <Mail size={16} strokeWidth={1.5} />, href: `mailto:${activeDraft.email}` }]
              : []),
            ...(activeDraft.phone
              ? [{ id: "telefono", label: "Teléfono", icon: <Phone size={16} strokeWidth={1.5} />, href: `tel:${activeDraft.phone}` }]
              : []),
          ]}
        />
        {saveError && <p className="mt-3 text-sm text-alto">{saveError}</p>}
        {saveNotice && <p className="mt-3 text-sm text-bajo">{saveNotice}</p>}
        <dl className="mt-6 space-y-3 text-sm">
          <div>
            <dt className="lx-help">Contacto</dt>
            <dd>{activeDraft.contact || "Sin contacto"}</dd>
          </div>
          <div>
            <dt className="lx-help">Correo</dt>
            <dd className="break-words">{activeDraft.email || "Sin correo"}</dd>
          </div>
          <div>
            <dt className="lx-help">Teléfono</dt>
            <dd>{activeDraft.phone || "Sin teléfono"}</dd>
          </div>
        </dl>
      </aside>

      <section className="lx-card min-w-0">
        <div className="lx-tabs px-2" role="tablist" aria-label="Ficha del cliente">
          <button type="button" role="tab" aria-selected={tab === "datos"} className="lx-tab" onClick={() => setTab("datos")}>
            Datos
          </button>
          <button type="button" role="tab" aria-selected={tab === "notas"} className="lx-tab" onClick={() => setTab("notas")}>
            Notas
          </button>
        </div>
        {tab === "datos" ? (
          <div className="grid gap-4 p-6 md:grid-cols-2">
            <label className="lx-label">
              Razón social o nombre *
              <input
                value={activeDraft.name}
                aria-invalid={Boolean(errors.name) || undefined}
                onChange={(event) => field("name", event.target.value)}
                className="lx-input mt-1"
              />
              {errors.name && <span className="mt-1 block text-sm text-alto">{errors.name}</span>}
            </label>
            <label className="lx-label">
              RUC / DNI
              <input
                value={activeDraft.taxId}
                aria-invalid={Boolean(errors.taxId) || undefined}
                onChange={(event) => field("taxId", event.target.value)}
                className="lx-input mt-1"
              />
              {errors.taxId && <span className="mt-1 block text-sm text-alto">{errors.taxId}</span>}
            </label>
            <label className="lx-label">
              Tipo
              <select
                value={activeDraft.kind}
                onChange={(event) => field("kind", event.target.value as ClientKind)}
                className="lx-select mt-1"
              >
                <option>Persona Jurídica</option>
                <option>Persona Natural</option>
              </select>
            </label>
            <label className="lx-label">
              Contacto
              <input
                value={activeDraft.contact}
                onChange={(event) => field("contact", event.target.value)}
                className="lx-input mt-1"
              />
            </label>
            <label className="lx-label">
              Correo
              <input
                value={activeDraft.email}
                aria-invalid={Boolean(errors.email) || undefined}
                onChange={(event) => field("email", event.target.value)}
                className="lx-input mt-1"
              />
              {errors.email && <span className="mt-1 block text-sm text-alto">{errors.email}</span>}
            </label>
            <label className="lx-label">
              Teléfono
              <input
                value={activeDraft.phone}
                aria-invalid={Boolean(errors.phone) || undefined}
                onChange={(event) => field("phone", event.target.value)}
                className="lx-input mt-1"
              />
              {errors.phone && <span className="mt-1 block text-sm text-alto">{errors.phone}</span>}
            </label>
          </div>
        ) : (
          <div className="p-6">
            <label className="lx-label">
              Notas
              <textarea
                value={activeDraft.notes}
                onChange={(event) => field("notes", event.target.value)}
                className="lx-textarea mt-1"
              />
            </label>
          </div>
        )}
        <div className="flex justify-end border-t border-border px-6 py-3">
          <button type="button" disabled={saving} className="lx-btn lx-btn-primary" onClick={() => void onSave()}>
            {saving ? "Guardando…" : "Guardar cliente"}
          </button>
        </div>
      </section>

      <aside className="min-w-0 space-y-4">
        <section aria-label="Logo del cliente" className="lx-card p-6">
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
        <section className="lx-card">
          <h2 className="border-b border-border px-6 py-3 text-[16px] font-medium">
            Casos del cliente <span className="font-normal text-ink-3">({linked.length})</span>
          </h2>
          {linked.length === 0 ? (
            <EmptyState className="m-4 border-0" title="Sin casos">
              Este cliente aún no tiene casos.
            </EmptyState>
          ) : (
            <ul>
              {linked.map((matter) => (
                <li key={matter.id} className="border-b border-border px-6 py-3 last:border-0 hover:bg-[var(--row-hover)]">
                  <Link href={`/casos/${matter.id}`} onClick={() => setActiveMatterId(matter.id)} className="block min-w-0">
                    <span className="block break-words text-sm font-medium text-ink">{matter.tag || matter.title}</span>
                    <span className="mt-1 block">
                      <CaseIdentity matter={matter} compact />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}

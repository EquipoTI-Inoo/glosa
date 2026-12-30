"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { caseSearchHaystack } from "@/lib/cases/display";
import { sentence } from "@/lib/text";
import { syncFromServer, useWorkspace, workspaceSync } from "@/lib/store/workspace";
import { MasonryList } from "@/components/ui/MasonryList";
import { LoadError, SkeletonRows } from "@/components/ui/LoadState";
import { compactErrors, hasErrors, requiredText, type FieldErrors } from "@/lib/forms/validate";
import type { Matter, MatterStatus, RepresentedParty } from "@/lib/types";

const statuses: Array<"todos" | MatterStatus> = ["todos", "activo", "en espera", "cerrado"];

export function CasesView() {
  const { cases, clients, caseItems, saveCase, setActiveMatterId } = useWorkspace();
  const workspaceStatus = workspaceSync.useStatus();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number]>("todos");
  const [clientId, setClientId] = useState("todos");
  const [party, setParty] = useState("todas");
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [caseDraft, setCaseDraft] = useState({
    title: "",
    clientId: "",
    representedParty: "Asesorado" as RepresentedParty,
    area: "",
    code: "",
    status: "activo" as MatterStatus,
  });
  const [caseErrors, setCaseErrors] = useState<FieldErrors<"title" | "clientId" | "area" | "code">>({});

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((item) => {
      if (status !== "todos" && item.status !== status) return false;
      if (clientId !== "todos" && item.clientId !== clientId) return false;
      if (party !== "todas" && item.representedParty !== party) return false;
      if (!q) return true;
      return caseSearchHaystack(item).includes(q);
    });
  }, [cases, query, status, clientId, party]);

  async function createCase() {
    const nextErrors = compactErrors<"title" | "clientId" | "area" | "code">({
      title: requiredText(caseDraft.title, "Ingresa el título del caso."),
      clientId: clients.length > 0 ? requiredText(caseDraft.clientId, "Selecciona el cliente.") : null,
      area: requiredText(caseDraft.area, "Ingresa la materia."),
      code: requiredText(caseDraft.code, "Ingresa el número de expediente."),
    });
    setCaseErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    setSaving(true);
    setSaveError(null);
    const provisionalId = `mat-${Date.now()}`;
    const selectedClient = clients.find((client) => client.id === caseDraft.clientId);
    const next: Matter = {
      id: provisionalId,
      code: caseDraft.code.trim(),
      title: caseDraft.title.trim(),
      tag: caseDraft.title.trim(),
      clientId: selectedClient?.id ?? "",
      client: selectedClient?.name ?? "",
      counterparty: "",
      representedParty: caseDraft.representedParty,
      area: caseDraft.area.trim(),
      forum: "",
      status: caseDraft.status,
      lawyer: "",
      description: "",
      notes: "",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const result = await saveCase(next);
    setSaving(false);
    if (!result.ok || !result.saved) {
      setSaveError(result.error || "No se pudo crear el caso en el servidor.");
      return;
    }
    setActiveMatterId(result.saved.id);
    setCreating(false);
    router.push(`/casos/${result.saved.id}`);
  }

  return (
    <Page>
      <PageHeader
        title="Casos"
        actions={
          <button type="button" className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground" onClick={() => setCreating(true)}>
            Nuevo caso
          </button>
        }
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por cliente, tag, parte o expediente"
          aria-label="Buscar caso"
          className="min-w-0 flex-1 basis-56 rounded-md border border-border bg-card px-3 py-2 text-sm"
        />
        <select aria-label="Estado" value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item === "todos" ? "Todos los estados" : sentence(item)}
            </option>
          ))}
        </select>
        <select aria-label="Cliente" value={clientId} onChange={(event) => setClientId(event.target.value)} className="min-w-0 max-w-full rounded-md border border-border bg-card px-2 py-2 text-sm">
          <option value="todos">Todos los clientes</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        <select aria-label="Parte representada" value={party} onChange={(event) => setParty(event.target.value)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
          <option value="todas">Todas las partes</option>
          <option>Demandante</option>
          <option>Demandado</option>
          <option>Tercero</option>
          <option>Denunciante</option>
          <option>Denunciado</option>
          <option>Asesorado</option>
          <option>Otra</option>
        </select>
      </div>

      {creating && (
        <form
          noValidate
          className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void createCase();
          }}
        >
          <h2 className="text-sm font-medium md:col-span-2">Nuevo caso</h2>
          {saveError && <p className="text-xs text-alto md:col-span-2">{saveError}</p>}
          <label className="text-sm">
            Título *
            <input value={caseDraft.title} onChange={(event) => setCaseDraft({ ...caseDraft, title: event.target.value })} aria-invalid={Boolean(caseErrors.title) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {caseErrors.title && <span className="mt-1 block text-xs text-alto">{caseErrors.title}</span>}
          </label>
          <label className="text-sm">
            Cliente *
            <select value={caseDraft.clientId} onChange={(event) => setCaseDraft({ ...caseDraft, clientId: event.target.value })} aria-invalid={Boolean(caseErrors.clientId) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2">
              <option value="">Selecciona un cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
            {caseErrors.clientId && <span className="mt-1 block text-xs text-alto">{caseErrors.clientId}</span>}
          </label>
          <label className="text-sm">
            Parte representada
            <select value={caseDraft.representedParty} onChange={(event) => setCaseDraft({ ...caseDraft, representedParty: event.target.value as RepresentedParty })} className="mt-1 w-full rounded-md border border-border px-3 py-2">
              <option>Demandante</option>
              <option>Demandado</option>
              <option>Tercero</option>
              <option>Denunciante</option>
              <option>Denunciado</option>
              <option>Asesorado</option>
              <option>Otra</option>
            </select>
          </label>
          <label className="text-sm">
            Materia *
            <input value={caseDraft.area} onChange={(event) => setCaseDraft({ ...caseDraft, area: event.target.value })} aria-invalid={Boolean(caseErrors.area) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {caseErrors.area && <span className="mt-1 block text-xs text-alto">{caseErrors.area}</span>}
          </label>
          <label className="text-sm">
            Número de expediente *
            <input value={caseDraft.code} onChange={(event) => setCaseDraft({ ...caseDraft, code: event.target.value })} aria-invalid={Boolean(caseErrors.code) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
            {caseErrors.code && <span className="mt-1 block text-xs text-alto">{caseErrors.code}</span>}
          </label>
          <label className="text-sm">
            Estado
            <select value={caseDraft.status} onChange={(event) => setCaseDraft({ ...caseDraft, status: event.target.value as MatterStatus })} className="mt-1 w-full rounded-md border border-border px-3 py-2">
              <option value="activo">Activo</option>
              <option value="en espera">En espera</option>
              <option value="cerrado">Cerrado</option>
            </select>
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" disabled={saving} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-60">
              {saving ? "Creando…" : "Crear caso"}
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setCreating(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {!cases.length ? (
        workspaceStatus === "loading" ? (
          <SkeletonRows className="mt-5" count={3} label="Cargando casos…" />
        ) : workspaceStatus === "error" ? (
          <LoadError className="mt-5" message="No se pudieron cargar los casos." onRetry={() => { workspaceSync.set("loading"); void syncFromServer(); }} />
        ) : (
          <p className="mt-5 rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-ink-3">Aún no hay casos registrados.</p>
        )
      ) : null}
      <MasonryList>
        {visible.map((item) => {
          const count = caseItems.filter((entry) => entry.caseId === item.id).length;
          return (
            <li key={item.id} className="min-w-0">
              <Link
                href={`/casos/${item.id}`}
                onClick={() => setActiveMatterId(item.id)}
                className="block min-w-0 max-w-full overflow-hidden rounded-[12px] border border-border bg-card p-4 hover:bg-surface-2"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  {(() => {
                    const owner = clients.find((client) => client.id === item.clientId);
                    return owner ? <ClientAvatar name={owner.name} logoAssetId={owner.logoAssetId} size="sm" decorative className="mt-0.5" /> : null;
                  })()}
                  <CaseIdentity matter={item} />
                </div>
                {item.title !== (item.tag || item.title) ? (
                  <h2 className="mt-2 font-serif text-xl leading-snug">{item.title}</h2>
                ) : null}
                <p className="mt-3 text-xs text-ink-3">
                  {sentence(item.status)} · {item.area} · {count} {count === 1 ? "elemento" : "elementos"}
                </p>
              </Link>
            </li>
          );
        })}
      </MasonryList>
    </Page>
  );
}

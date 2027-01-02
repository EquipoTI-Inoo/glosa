"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Columns3, LayoutGrid } from "lucide-react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { caseSearchHaystack } from "@/lib/cases/display";
import { cn } from "@/lib/cn";
import { sentence } from "@/lib/text";
import { syncFromServer, useWorkspace, workspaceSync } from "@/lib/store/workspace";
import { MasonryList } from "@/components/ui/MasonryList";
import { LoadError, SkeletonRows } from "@/components/ui/LoadState";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusText } from "@/components/ui/StatusText";
import { compactErrors, hasErrors, requiredText, type FieldErrors } from "@/lib/forms/validate";
import type { Matter, MatterStatus, RepresentedParty } from "@/lib/types";

const statuses: Array<"todos" | MatterStatus> = ["todos", "activo", "en espera", "cerrado"];

export function CasesView() {
  const { cases, clients, caseItems, saveCase, setActiveMatterId } = useWorkspace();
  const workspaceStatus = workspaceSync.useStatus();
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"tarjetas" | "tablero">("tarjetas");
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
          <button type="button" className="lx-btn lx-btn-primary" onClick={() => setCreating(true)}>
            Nuevo caso
          </button>
        }
      />

      <div className="lx-tabs mt-4">
        <div className="flex flex-wrap" role="tablist" aria-label="Estado de los casos">
        {statuses.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={status === item}
            className="lx-tab"
            onClick={() => setStatus(item)}
          >
            {item === "todos" ? "Todos" : sentence(item)}
          </button>
        ))}
        </div>
        <div className="ml-auto flex items-center gap-1 pb-1" role="group" aria-label="Diseño de la lista">
          {([["tarjetas", "Tarjetas", LayoutGrid], ["tablero", "Tablero", Columns3]] as const).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={layout === value}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px]", layout === value ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:text-ink")}
              onClick={() => setLayout(value)}
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por cliente, tag, parte o expediente"
          aria-label="Buscar caso"
          className="lx-input min-w-0 flex-1 basis-56"
        />
        <select aria-label="Cliente" value={clientId} onChange={(event) => setClientId(event.target.value)} className="lx-select lx-select-inline min-w-0 max-w-full">
          <option value="todos">Todos los clientes</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        <select aria-label="Parte representada" value={party} onChange={(event) => setParty(event.target.value)} className="lx-select lx-select-inline">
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
          className="lx-card mt-4 grid gap-4 p-6 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void createCase();
          }}
        >
          <h2 className="text-sm font-medium md:col-span-2">Nuevo caso</h2>
          {saveError && <p className="text-xs text-alto md:col-span-2">{saveError}</p>}
          <label className="text-sm">
            Título *
            <input value={caseDraft.title} onChange={(event) => setCaseDraft({ ...caseDraft, title: event.target.value })} aria-invalid={Boolean(caseErrors.title) || undefined} className="lx-input mt-1" />
            {caseErrors.title && <span className="mt-1 block text-xs text-alto">{caseErrors.title}</span>}
          </label>
          <label className="text-sm">
            Cliente *
            <select value={caseDraft.clientId} onChange={(event) => setCaseDraft({ ...caseDraft, clientId: event.target.value })} aria-invalid={Boolean(caseErrors.clientId) || undefined} className="lx-select mt-1">
              <option value="">Selecciona un cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
            {caseErrors.clientId && <span className="mt-1 block text-xs text-alto">{caseErrors.clientId}</span>}
          </label>
          <label className="text-sm">
            Parte representada
            <select value={caseDraft.representedParty} onChange={(event) => setCaseDraft({ ...caseDraft, representedParty: event.target.value as RepresentedParty })} className="lx-select mt-1">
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
            <input value={caseDraft.area} onChange={(event) => setCaseDraft({ ...caseDraft, area: event.target.value })} aria-invalid={Boolean(caseErrors.area) || undefined} className="lx-input mt-1" />
            {caseErrors.area && <span className="mt-1 block text-xs text-alto">{caseErrors.area}</span>}
          </label>
          <label className="text-sm">
            Número de expediente *
            <input value={caseDraft.code} onChange={(event) => setCaseDraft({ ...caseDraft, code: event.target.value })} aria-invalid={Boolean(caseErrors.code) || undefined} className="lx-input mt-1" />
            {caseErrors.code && <span className="mt-1 block text-xs text-alto">{caseErrors.code}</span>}
          </label>
          <label className="text-sm">
            Estado
            <select value={caseDraft.status} onChange={(event) => setCaseDraft({ ...caseDraft, status: event.target.value as MatterStatus })} className="lx-select mt-1">
              <option value="activo">Activo</option>
              <option value="en espera">En espera</option>
              <option value="cerrado">Cerrado</option>
            </select>
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" disabled={saving} className="lx-btn lx-btn-primary">
              {saving ? "Creando…" : "Crear caso"}
            </button>
            <button type="button" className="lx-btn lx-btn-secondary" onClick={() => setCreating(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {!cases.length ? (
        workspaceStatus === "loading" ? (
          <SkeletonRows className="mt-5" count={3} label="Cargando casos…" />
        ) : workspaceStatus === "error" ? (
          <LoadError className="mt-5" message="No se pudieron cargar los casos." onRetry={() => { workspaceSync.set("loading"); void syncFromServer(); }} />
        ) : (
          <EmptyState className="mt-5" title="Aún no hay casos">Cree el primero con «Nuevo caso».</EmptyState>
        )
      ) : null}
      {cases.length > 0 && visible.length === 0 ? (
        <EmptyState
          className="mt-5"
          title="Ningún caso coincide"
          actions={
            <button
              type="button"
              className="lx-btn lx-btn-secondary"
              onClick={() => {
                setQuery("");
                setStatus("todos");
                setClientId("todos");
                setParty("todas");
              }}
            >
              Limpiar filtros
            </button>
          }
        >
          No hay resultados con la búsqueda y los filtros aplicados.
        </EmptyState>
      ) : null}
      {layout === "tablero" ? (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {(["activo", "en espera", "cerrado"] as const).map((column) => {
            const rows = visible.filter((item) => item.status === column);
            return (
              <section key={column} className="rounded-[8px] bg-[#F0F3F8] p-2">
                <h2 className="flex h-9 items-center justify-between px-2 text-[14px] font-medium">
                  <span>{sentence(column)}</span>
                  <span className="text-ink-3">{rows.length}</span>
                </h2>
                <ul className="space-y-2">
                  {rows.map((item) => (
                    <li key={item.id}>
                      <Link href={`/casos/${item.id}`} onClick={() => setActiveMatterId(item.id)} className="lx-card block p-3 hover:bg-surface-2">
                        <CaseIdentity matter={item} compact />
                        <p className="mt-2 text-sm text-ink-2">{item.area}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
      <MasonryList>
        {visible.map((item) => {
          const count = caseItems.filter((entry) => entry.caseId === item.id).length;
          return (
            <li key={item.id} className="min-w-0">
              <Link
                href={`/casos/${item.id}`}
                onClick={() => setActiveMatterId(item.id)}
                className="lx-card block min-w-0 max-w-full overflow-hidden p-4 hover:bg-surface-2"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  {(() => {
                    const owner = clients.find((client) => client.id === item.clientId);
                    return owner ? <ClientAvatar name={owner.name} logoAssetId={owner.logoAssetId} size="sm" decorative className="mt-0.5" /> : null;
                  })()}
                  <CaseIdentity matter={item} compact />
                </div>
                {item.title !== (item.tag || item.title) ? (
                  <h2 className="mt-2 text-[16px] font-medium leading-6">{item.title}</h2>
                ) : null}
                <div className="mt-3 text-sm text-ink-3">
                  <StatusText tone={item.status === "activo" ? "low" : item.status === "en espera" ? "medium" : "muted"}>{sentence(item.status)}</StatusText>
                  <p>{[item.area, `${count} ${count === 1 ? "elemento" : "elementos"}`].filter(Boolean).join(" · ")}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </MasonryList>
      )}
    </Page>
  );
}

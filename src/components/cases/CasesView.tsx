"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { caseSearchHaystack } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import type { Matter, MatterStatus } from "@/lib/types";

const statuses: Array<"todos" | MatterStatus> = ["todos", "activo", "en espera", "cerrado"];

export function CasesView() {
  const { cases, clients, caseItems, saveCase, setActiveMatterId } = useWorkspace();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number]>("todos");
  const [clientId, setClientId] = useState("todos");
  const [party, setParty] = useState("todas");
  const [creating, setCreating] = useState(false);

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

  function createCase() {
    const id = `mat-${Date.now()}`;
    const firstClient = clients[0];
    const next: Matter = {
      id,
      code: `EXP-2026-${String(cases.length + 150).padStart(4, "0")}`,
      title: "Nuevo caso",
      tag: "Nuevo caso",
      clientId: firstClient?.id ?? "",
      client: firstClient?.name ?? "",
      counterparty: "",
      representedParty: "Asesorado",
      area: "Por definir",
      forum: "",
      status: "activo",
      lawyer: "",
      description: "",
      notes: "",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    saveCase(next);
    setActiveMatterId(id);
    setCreating(false);
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Estudio</p>
          <h1 className="mt-1 font-serif text-3xl">Casos</h1>
          <p className="mt-1 text-sm text-ink-2">Cada caso se identifica por su nombre corto, el cliente y la parte representada.</p>
        </div>
        <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={() => setCreating(true)}>
          Nuevo caso
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por cliente, tag, parte o expediente"
          className="min-w-0 flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm"
        />
        <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item === "todos" ? "Todos los estados" : item}
            </option>
          ))}
        </select>
        <select value={clientId} onChange={(event) => setClientId(event.target.value)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
          <option value="todos">Todos los clientes</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        <select value={party} onChange={(event) => setParty(event.target.value)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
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
        <div className="mt-4 rounded-[12px] border border-border bg-card p-4">
          <p className="text-sm">Se creará una carpeta vacía. Podrá completar el perfil al abrirla.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={createCase}>
              Crear caso
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setCreating(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <ul className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => {
          const count = caseItems.filter((entry) => entry.caseId === item.id).length;
          return (
            <li key={item.id}>
              <Link
                href={`/casos/${item.id}`}
                onClick={() => setActiveMatterId(item.id)}
                className="block rounded-[12px] border border-border bg-card p-4 hover:bg-surface-2"
              >
                <CaseIdentity matter={item} />
                {item.title !== (item.tag || item.title) ? (
                  <h2 className="mt-2 font-serif text-xl leading-snug">{item.title}</h2>
                ) : null}
                <p className="mt-3 text-xs text-ink-3">
                  {item.status} · {item.area} · {count} elementos
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

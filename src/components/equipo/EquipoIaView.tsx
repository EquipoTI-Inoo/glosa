"use client";

import { useEffect, useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canManageUsers, canOperateAgents } from "@/lib/auth/session";
import type { AgentProposalRecord, AgentRecord, AgentRunRecord } from "@/lib/agents/types";
import { useWorkspace } from "@/lib/store/workspace";

type Tab = "propuestas" | "equipo" | "ejecuciones";

const AUTONOMY_LABEL: Record<AgentRecord["autonomy"], string> = {
  observe: "Observar",
  propose: "Proponer",
  execute: "Ejecutar",
};

const ACTION_LABEL: Record<AgentProposalRecord["actionType"], string> = {
  create_deadline: "Crear plazo",
  flag_risk: "Marcar riesgo",
  follow_up_client: "Seguimiento al cliente",
  generate_minutes: "Generar minuta",
  case_note: "Nota del caso",
};

const TRIGGER_LABEL: Record<string, string> = {
  daily_round: "Ronda diaria",
  event: "Evento",
  manual: "Manual",
  delegated: "Delegado",
};

export function EquipoIaView() {
  const { session } = useAuth();
  const { cases } = useWorkspace();
  const canManage = session ? canManageUsers(session.role) : false;
  // El practicante ve las propuestas pero no puede aprobar, rechazar ni ejecutar agentes (el servidor también lo bloquea).
  const canOperate = session ? canOperateAgents(session.role) : false;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("propuestas");
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [proposals, setProposals] = useState<AgentProposalRecord[]>([]);
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { title: string; description: string }>>({});
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  async function refresh(keepError = false) {
    try {
      const [agentsRes, proposalsRes, runsRes] = await Promise.all([
        fetch("/api/agents", { credentials: "include" }),
        fetch("/api/agents/proposals", { credentials: "include" }),
        fetch("/api/agents/runs", { credentials: "include" }),
      ]);
      if (!agentsRes.ok || !proposalsRes.ok || !runsRes.ok) {
        setError("No se pudo cargar el equipo de IA.");
        return;
      }
      const agentsData = (await agentsRes.json()) as { agents: AgentRecord[] };
      const proposalsData = (await proposalsRes.json()) as { proposals: AgentProposalRecord[] };
      const runsData = (await runsRes.json()) as { runs: AgentRunRecord[] };
      setAgents(agentsData.agents);
      setProposals(proposalsData.proposals);
      setRuns(runsData.runs);
      if (!keepError) setError(null);
      window.dispatchEvent(new Event("lexia:proposals-changed"));
    } catch {
      setError("No hay conexión con el servidor. Inténtelo de nuevo.");
    }
  }

  /** Ejecuta una acción contra la API mostrando el error del servidor o de red. */
  async function act(id: string, request: () => Promise<Response>, fallback: string) {
    setBusyId(id);
    setError(null);
    try {
      const response = await request();
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error || fallback);
        await refresh(true);
        return false;
      }
      await refresh();
      return true;
    } catch {
      setError("No hay conexión con el servidor. Inténtelo de nuevo.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetch("/api/agents", { credentials: "include" }),
      fetch("/api/agents/proposals", { credentials: "include" }),
      fetch("/api/agents/runs", { credentials: "include" }),
    ]).then(async ([agentsRes, proposalsRes, runsRes]) => {
      if (cancelled) return;
      if (!agentsRes.ok || !proposalsRes.ok || !runsRes.ok) {
        setError("No se pudo cargar el equipo de IA.");
        return;
      }
      const agentsData = (await agentsRes.json()) as { agents: AgentRecord[] };
      const proposalsData = (await proposalsRes.json()) as { proposals: AgentProposalRecord[] };
      const runsData = (await runsRes.json()) as { runs: AgentRunRecord[] };
      if (cancelled) return;
      setAgents(agentsData.agents);
      setProposals(proposalsData.proposals);
      setRuns(runsData.runs);
      setError(null);
      window.dispatchEvent(new Event("lexia:proposals-changed"));
    }).catch(() => {
      if (!cancelled) setError("No hay conexión con el servidor. Inténtelo de nuevo.");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pending = useMemo(() => proposals.filter((item) => item.status === "pending"), [proposals]);

  async function decide(proposal: AgentProposalRecord, decision: "approve" | "reject") {
    const draft = drafts[proposal.id];
    await act(
      proposal.id,
      () =>
        fetch(`/api/agents/proposals/${proposal.id}/decide`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            title: draft?.title ?? proposal.title,
            description: draft?.description ?? proposal.description,
          }),
        }),
      "No se pudo revisar la propuesta.",
    );
  }

  async function patchAgent(agent: AgentRecord, partial: Partial<AgentRecord>) {
    await act(
      agent.id,
      () =>
        fetch(`/api/agents/${agent.id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(partial),
        }),
      "No se pudo actualizar el agente.",
    );
  }

  return (
    <div className="h-full overflow-x-hidden overflow-y-auto px-4 py-5 lg:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Estudio</p>
      <h1 className="mt-1 font-serif text-3xl">Equipo IA</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-2">
        Agentes internos que observan el estudio, proponen acciones y esperan la decisión del abogado.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            ["propuestas", `Propuestas pendientes (${pending.length})`],
            ["equipo", "Equipo de agentes"],
            ["ejecuciones", "Ejecuciones y costos"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={
              tab === id
                ? "rounded-full bg-[#6D3BE6] px-3 py-1.5 text-sm text-white"
                : "rounded-full border border-border px-3 py-1.5 text-sm"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-sm text-alto">{error}</p>}

      {tab === "propuestas" && (
        <ul className="mt-5 space-y-3">
          {pending.length === 0 && (
            <li className="rounded-[12px] border border-border bg-card p-4 text-sm text-ink-2">
              No hay propuestas pendientes. Ejecute un agente o la ronda diaria.
            </li>
          )}
          {pending.map((proposal) => {
            const agent = agents.find((item) => item.id === proposal.agentId);
            const matter = cases.find((item) => item.id === proposal.caseId);
            const draft = drafts[proposal.id] ?? { title: proposal.title, description: proposal.description };
            return (
              <li key={proposal.id} className="rounded-[12px] border border-border bg-card p-4">
                <p className="text-xs text-ink-3">{agent?.name ?? "Agente"} · {ACTION_LABEL[proposal.actionType]}</p>
                {matter && (
                  <div className="mt-1">
                    <CaseIdentity matter={matter} compact />
                  </div>
                )}
                <input
                  value={draft.title}
                  onChange={(event) =>
                    setDrafts((current) => ({ ...current, [proposal.id]: { ...draft, title: event.target.value } }))
                  }
                  className="mt-2 w-full rounded-md border border-border px-3 py-2 text-sm font-medium"
                />
                <textarea
                  value={draft.description}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [proposal.id]: { ...draft, description: event.target.value },
                    }))
                  }
                  className="mt-2 min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm"
                />
                {canOperate ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg disabled:opacity-50"
                      disabled={busyId === proposal.id}
                      onClick={() => void decide(proposal, "approve")}
                    >
                      {busyId === proposal.id ? "Aplicando…" : "Aprobar y aplicar"}
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-50"
                      disabled={busyId === proposal.id}
                      onClick={() => void decide(proposal, "reject")}
                    >
                      Rechazar
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-ink-3">
                    Solo un abogado, socio o administrador puede aprobar o rechazar propuestas.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {tab === "equipo" && (
        <div className="mt-5 space-y-3">
          {canManage && (
            <div className="rounded-[12px] border border-border bg-card p-4">
              {!creating ? (
                <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg" onClick={() => setCreating(true)}>
                  Crear agente
                </button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="Nombre del agente"
                    className="min-w-0 flex-1 rounded-md border border-border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg"
                    onClick={() => {
                      void act(
                        "nuevo-agente",
                        () =>
                          fetch("/api/agents", {
                            method: "POST",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name: newName, runDaily: true }),
                          }),
                        "No se pudo crear el agente.",
                      ).then((ok) => {
                        if (!ok) return;
                        setCreating(false);
                        setNewName("");
                      });
                    }}
                  >
                    Guardar
                  </button>
                </div>
              )}
            </div>
          )}
          <ul className="grid gap-3 md:grid-cols-2">
            {agents.map((agent) => (
              <li key={agent.id} className="rounded-[12px] border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">{agent.name}</h2>
                    <p className="text-xs text-ink-3">{agent.role}</p>
                  </div>
                  <label className="text-xs">
                    <input
                      type="checkbox"
                      checked={agent.enabled}
                      disabled={!canManage}
                      onChange={(event) => void patchAgent(agent, { enabled: event.target.checked })}
                    />{" "}
                    Activo
                  </label>
                </div>
                <p className="mt-2 text-sm text-ink-2">{agent.mission}</p>
                <label className="mt-3 block text-xs">
                  Autonomía
                  <select
                    value={agent.autonomy}
                    disabled={!canManage}
                    onChange={(event) => void patchAgent(agent, { autonomy: event.target.value as AgentRecord["autonomy"] })}
                    className="mt-1 w-full rounded-md border border-border px-2 py-1.5 text-sm"
                  >
                    <option value="observe">{AUTONOMY_LABEL.observe}</option>
                    <option value="propose">{AUTONOMY_LABEL.propose}</option>
                    <option value="execute">{AUTONOMY_LABEL.execute}</option>
                  </select>
                </label>
                <label className="mt-2 flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={agent.runDaily}
                    disabled={!canManage}
                    onChange={(event) => void patchAgent(agent, { runDaily: event.target.checked })}
                  />
                  Ronda diaria
                </label>
                <label className="mt-2 block text-xs">
                  Misión
                  <textarea
                    defaultValue={agent.mission}
                    disabled={!canManage}
                    onBlur={(event) => void patchAgent(agent, { mission: event.target.value })}
                    className="mt-1 min-h-16 w-full rounded-md border border-border px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="mt-2 block text-xs">
                  Instrucciones
                  <textarea
                    defaultValue={agent.instructions}
                    disabled={!canManage}
                    onBlur={(event) => void patchAgent(agent, { instructions: event.target.value })}
                    className="mt-1 min-h-16 w-full rounded-md border border-border px-2 py-1.5 text-sm"
                  />
                </label>
                {canOperate && (
                  <button
                    type="button"
                    className="mt-3 rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-50"
                    disabled={busyId === agent.id}
                    onClick={() =>
                      void act(
                        agent.id,
                        () => fetch(`/api/agents/${agent.id}/run`, { method: "POST", credentials: "include" }),
                        "No se pudo ejecutar el agente.",
                      )
                    }
                  >
                    {busyId === agent.id ? "Ejecutando…" : "Ejecutar ahora"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "ejecuciones" && (
        <div className="mt-5">
          {canManage && (
            <button
              type="button"
              className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg"
              disabled={busyId === "ronda"}
              onClick={() =>
                void act(
                  "ronda",
                  () => fetch("/api/agents/daily-round", { method: "POST", credentials: "include" }),
                  "No se pudo correr la ronda diaria.",
                )
              }
            >
              {busyId === "ronda" ? "Corriendo…" : "Correr ronda diaria"}
            </button>
          )}
          <div className="mt-4 overflow-x-auto rounded-[12px] border border-border bg-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-border text-xs text-ink-2">
                <tr>
                  <th className="px-3 py-2">Agente</th>
                  <th className="px-3 py-2">Disparador</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Resumen</th>
                  <th className="px-3 py-2">Tokens</th>
                  <th className="px-3 py-2">Costo estimado</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-2">{agents.find((agent) => agent.id === run.agentId)?.name ?? run.agentId}</td>
                    <td className="px-3 py-2">{TRIGGER_LABEL[run.triggerType] ?? run.triggerType}</td>
                    <td className="px-3 py-2">{run.status}</td>
                    <td className="px-3 py-2">{run.summary}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {run.tokensIn}/{run.tokensOut}
                    </td>
                    <td className="px-3 py-2 tabular-nums">US$ {run.estimatedCostUsd.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

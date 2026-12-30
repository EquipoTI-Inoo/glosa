"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Pause, Pencil, Play, Plus, Power } from "lucide-react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { AgentFace } from "@/components/equipo/AgentAvatar";
import { AgentTrace } from "@/components/equipo/AgentTrace";
import { Badge, ErrorNote, Panel, btn, card, input, plural, when } from "@/components/equipo/kit";
import { AgentTemplates } from "@/components/equipo/AgentTemplates";
import { LoadError, SkeletonCards, type LoadStatus } from "@/components/ui/LoadState";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { sentence } from "@/lib/text";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canManageUsers, canOperateAgents } from "@/lib/auth/session";
import { ACTION_TOOLS, DAILY_ROUND_HOUR, EVENT_TRIGGERS, LEVELS, READ_TOOLS, TIERS, isActionTool, isReadTool } from "@/lib/agents/studio";
import type { AgentsPayload, AiInfo } from "@/lib/agents/overview";
import type { AgentLook, AgentProposalRecord, AgentRecord, AgentRunRecord } from "@/lib/agents/types";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";
import { cn } from "@/lib/cn";

type Tab = "agentes" | "propuestas" | "ejecuciones";
type DirectoryEntry = { id: string; name: string; slug: string; look: AgentLook; archived: boolean };
type RunResult =
  | { skipped: true; reason: string }
  | { skipped: false; run: AgentRunRecord; proposals: AgentProposalRecord[]; observed: number };

const TRIGGER_LABEL: Record<string, string> = {
  daily_round: "Ronda diaria",
  event: "Evento",
  manual: "Manual",
  delegated: "Delegado",
};

const STATUS_TONE: Record<string, "plain" | "violet" | "ok" | "bad"> = {
  completado: "ok",
  "en curso": "violet",
  fallido: "bad",
};

async function readError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  return data.error || fallback;
}

function whenText(agent: AgentRecord) {
  const list = [
    agent.runDaily ? DAILY_ROUND_HOUR.toLowerCase() : null,
    ...agent.triggers.filter((trigger) => trigger in EVENT_TRIGGERS).map((trigger) => `cuando ${EVENT_TRIGGERS[trigger].charAt(0).toLowerCase()}${EVENT_TRIGGERS[trigger].slice(1)}`),
  ].filter(Boolean);
  return list.length ? sentence(list.join("; ")) : "Solo cuando alguien lo ejecuta";
}

// ---------- Propuesta ----------

function ProposalCard({
  proposal,
  agent,
  canOperate,
  busy,
  onDecide,
}: {
  proposal: AgentProposalRecord;
  agent?: Pick<DirectoryEntry, "name" | "look" | "slug">;
  canOperate: boolean;
  busy: boolean;
  onDecide: (proposal: AgentProposalRecord, decision: "approve" | "reject", edits: { title: string; description: string }) => void;
}) {
  const { cases } = useWorkspace();
  const matter = cases.find((item) => item.id === proposal.caseId);
  const [title, setTitle] = useState(proposal.title);
  const [description, setDescription] = useState(proposal.description);
  const meta = ACTION_TOOLS[proposal.actionType];
  return (
    <li className={cn(card, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center gap-2">
        {agent ? (
          <span className="flex items-center gap-2 text-sm font-semibold">
            <AgentFace agent={agent} size={24} />
            {agent.name}
          </span>
        ) : null}
        <Badge tone="violet">{meta?.title ?? proposal.actionType}</Badge>
        {meta?.sensitive ? <Badge tone="warn">Delicada</Badge> : null}
        <span className="text-[12.5px] text-ink-3">{when(proposal.createdAt)}</span>
      </div>
      {matter ? (
        <div className="mt-2">
          <CaseIdentity matter={matter} compact />
        </div>
      ) : null}
      <label className="sr-only" htmlFor={`titulo-${proposal.id}`}>
        Título de la propuesta
      </label>
      <input
        id={`titulo-${proposal.id}`}
        value={title}
        disabled={!canOperate}
        onChange={(event) => setTitle(event.target.value)}
        className={cn(input, "mt-3 font-medium")}
      />
      <label className="sr-only" htmlFor={`detalle-${proposal.id}`}>
        Detalle de la propuesta
      </label>
      <textarea
        id={`detalle-${proposal.id}`}
        value={description}
        disabled={!canOperate}
        onChange={(event) => setDescription(event.target.value)}
        className={cn(input, "mt-2 min-h-20")}
      />
      {canOperate ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={cn(btn.main, btn.sm)} disabled={busy} onClick={() => onDecide(proposal, "approve", { title, description })}>
            {busy ? "Aplicando…" : "Aprobar y aplicar"}
          </button>
          <button type="button" className={cn(btn.soft, btn.sm)} disabled={busy} onClick={() => onDecide(proposal, "reject", { title, description })}>
            Rechazar
          </button>
        </div>
      ) : (
        <p className="mt-3 text-[13px] text-ink-3">Solo abogados, socios o administradores pueden decidir.</p>
      )}
    </li>
  );
}

// ---------- Vista ----------

/**
 * `initial`: agentes traídos en el servidor (null si no se pudieron traer).
 * `waitForServer`: armazón mientras el servidor los resuelve; no pide nada a la API.
 */
export function EquipoIaView({ initial = null, waitForServer = false }: { initial?: AgentsPayload | null; waitForServer?: boolean } = {}) {
  const { session } = useAuth();
  const { refreshDeadlines } = useOps();
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get("agente");
  const canManage = session ? canManageUsers(session.role) : false;
  // El practicante ve las propuestas pero no puede aprobar, rechazar ni ejecutar agentes (el servidor también lo bloquea).
  const canOperate = session ? canOperateAgents(session.role) : false;

  const [tab, setTab] = useState<Tab>("agentes");
  const [detailTab, setDetailTab] = useState<"actividad" | "propuestas">("actividad");
  const [agents, setAgents] = useState<AgentRecord[]>(initial?.agents ?? []);
  const [proposals, setProposals] = useState<AgentProposalRecord[]>([]);
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [directory, setDirectory] = useState<DirectoryEntry[]>([]);
  const [ai, setAi] = useState<AiInfo | null>(initial?.ai ?? null);
  // «Cargando» y «vacío» son distintos: el vacío solo se muestra con la respuesta confirmada.
  const [status, setStatus] = useState<LoadStatus>(initial ? "ready" : "loading");
  const loaded = status !== "loading";
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);

  // Agentes y actividad se piden en paralelo y se pintan por separado: las propuestas
  // y ejecuciones no retrasan las tarjetas.
  const loadAgents = useCallback(async () => {
    const response = await fetch("/api/agents", { credentials: "include" });
    if (!response.ok) throw new Error(await readError(response, "No se pudieron cargar los agentes."));
    const data = (await response.json()) as AgentsPayload;
    setAgents(data.agents);
    setAi(data.ai ?? null);
    setStatus("ready");
  }, []);

  const loadActivity = useCallback(async () => {
    const [proposalsRes, runsRes] = await Promise.all([
      fetch("/api/agents/proposals", { credentials: "include" }),
      fetch("/api/agents/runs", { credentials: "include" }),
    ]);
    if (!proposalsRes.ok || !runsRes.ok) throw new Error("No se pudieron cargar las propuestas y ejecuciones.");
    const proposalsData = (await proposalsRes.json()) as { proposals: AgentProposalRecord[] };
    const runsData = (await runsRes.json()) as { runs: AgentRunRecord[]; agents?: DirectoryEntry[] };
    setProposals(proposalsData.proposals);
    setRuns(runsData.runs);
    setDirectory(runsData.agents ?? []);
    window.dispatchEvent(new Event("lexia:proposals-changed"));
  }, []);

  const load = useCallback(
    async (keepError = false, withAgents = true) => {
      const [agentsResult, activityResult] = await Promise.allSettled([withAgents ? loadAgents() : Promise.resolve(), loadActivity()]);
      if (agentsResult.status === "rejected") {
        // Sin lista confirmada: estado de error con «Reintentar» (nunca el estado vacío).
        setStatus((current) => (current === "ready" ? current : "error"));
      }
      const failed = [agentsResult, activityResult].find((result) => result.status === "rejected");
      if (failed) {
        const reason = (failed as PromiseRejectedResult).reason;
        setError(reason instanceof TypeError ? "No hay conexión con el servidor. Inténtalo de nuevo." : reason instanceof Error ? reason.message : "No se pudo cargar el equipo de IA.");
      } else if (!keepError) setError(null);
    },
    [loadAgents, loadActivity],
  );

  const retry = () => {
    setStatus("loading");
    setError(null);
    void load();
  };

  useEffect(() => {
    if (waitForServer) return;
    // Si los agentes vinieron del servidor, solo falta la actividad.
    void Promise.resolve().then(() => load(false, !initial));
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Ejecuta una acción contra la API mostrando el error del servidor o de red. */
  async function act<T>(id: string, request: () => Promise<Response>, fallback: string): Promise<T | null> {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const response = await request();
      if (!response.ok) {
        setError(await readError(response, fallback));
        await load(true);
        return null;
      }
      const data = (await response.json().catch(() => ({}))) as T;
      await load();
      return data;
    } catch {
      setError("No hay conexión con el servidor. Inténtalo de nuevo.");
      return null;
    } finally {
      setBusyId(null);
    }
  }

  const pending = useMemo(() => proposals.filter((item) => item.status === "pending"), [proposals]);
  const nameOf = (id: string) =>
    agents.find((agent) => agent.id === id) ?? directory.find((agent) => agent.id === id) ?? null;

  async function decide(proposal: AgentProposalRecord, decision: "approve" | "reject", edits: { title: string; description: string }) {
    await act(
      proposal.id,
      () =>
        fetch(`/api/agents/proposals/${encodeURIComponent(proposal.id)}/decide`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, ...edits }),
        }),
      "No se pudo revisar la propuesta.",
    );
    if (decision === "approve") void refreshDeadlines();
  }

  async function power(agent: AgentRecord) {
    await act(
      agent.id,
      () =>
        fetch(`/api/agents/${encodeURIComponent(agent.id)}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ enabled: !agent.enabled }),
        }),
      agent.enabled ? "No se pudo pausar el agente." : "No se pudo activar el agente.",
    );
  }

  async function runNow(agent: AgentRecord) {
    const result = await act<RunResult>(
      agent.id,
      () => fetch(`/api/agents/${encodeURIComponent(agent.id)}/run`, { method: "POST", credentials: "include" }),
      "No se pudo ejecutar el agente.",
    );
    if (!result) return;
    if (result.skipped) setNotice(`${agent.name} no trabajó: ${result.reason.charAt(0).toLowerCase()}${result.reason.slice(1)}`);
    else setNotice(result.run.summary.split("\n")[0]);
  }

  async function archive(agent: AgentRecord) {
    const ok = await act(
      agent.id,
      () => fetch(`/api/agents/${encodeURIComponent(agent.id)}`, { method: "DELETE", credentials: "include" }),
      "No se pudo archivar el agente.",
    );
    if (ok) {
      setConfirmArchive(false);
      setNotice(`${agent.name} quedó archivado. Su historial se conserva en Ejecuciones y costos.`);
      router.push("/equipo-ia");
    }
  }

  const lastRun = (agent: AgentRecord) => runs.find((run) => run.agentId === agent.id) ?? null;
  const pendingOf = (agent: AgentRecord) => pending.filter((item) => item.agentId === agent.id).length;
  const working = (agent: AgentRecord) => busyId === agent.id;
  const state = (agent: AgentRecord) => {
    if (!agent.enabled) return "En pausa";
    if (working(agent)) return "Trabajando ahora";
    const count = pendingOf(agent);
    return count ? `${count} ${count === 1 ? "propuesta espera" : "propuestas esperan"}` : "Sin pendientes";
  };
  const open = (agent: AgentRecord) => {
    setConfirmArchive(false);
    setDetailTab("actividad");
    router.push(`/equipo-ia?agente=${encodeURIComponent(agent.id)}`);
  };

  const aiNotice =
    ai && !ai.available ? (
      <p className="mt-4 rounded-[12px] border border-dashed border-border-strong px-4 py-2.5 text-[13px] text-ink-2">
        El servicio de IA no está conectado: los agentes trabajan con las reglas locales de LexIA y no gastan tokens.
      </p>
    ) : null;
  const messages = (
    <div className="mt-3 space-y-2" aria-live="polite">
      <ErrorNote>{error}</ErrorNote>
      {notice ? <p className="rounded-[12px] bg-primary-subtle px-4 py-2.5 text-sm text-primary-text">{notice}</p> : null}
    </div>
  );

  // ---------- Detalle del agente ----------

  if (selectedId) {
    const agent = agents.find((item) => item.id === selectedId);
    if (!agent) {
      return (
        <Page>
          <button type="button" onClick={() => router.push("/equipo-ia")} className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
            <ArrowLeft size={15} aria-hidden />
            Equipo IA
          </button>
          {messages}
          {loaded ? (
            <div className={cn(card, "mt-4 max-w-xl p-6")}>
              <h1 className="font-display text-xl font-bold">Agente no disponible</h1>
              <p className="mt-2 text-sm text-ink-2">Este agente no existe, fue archivado o es personal de otra persona.</p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink-2">Cargando…</p>
          )}
        </Page>
      );
    }
    const mine = pending.filter((item) => item.agentId === agent.id);
    const done = runs.filter((run) => run.agentId === agent.id);
    const decided = proposals.filter((item) => item.agentId === agent.id && item.status !== "pending");
    const reads = agent.allowedTools.filter(isReadTool);
    const actions = agent.allowedTools.filter(isActionTool);
    return (
      <Page>
        <button type="button" onClick={() => router.push("/equipo-ia")} className="inline-flex items-center gap-1.5 rounded-[8px] text-sm text-ink-2 hover:text-ink">
          <ArrowLeft size={15} aria-hidden />
          Equipo IA
        </button>
        <PageHeader
          className="mt-3"
          title={agent.name}
          badge={agent.ownerId ? <Badge>Solo tú</Badge> : null}
          description={agent.role}
          actions={
            <>
              {canManage ? (
                <Link className={cn(btn.soft, "min-w-9 justify-center px-2")} title="Editar agente" href={`/equipo-ia/${encodeURIComponent(agent.id)}/editar`}>
                  <Pencil size={15} aria-hidden />
                  <span className="sr-only">Editar</span>
                </Link>
              ) : null}
              {canManage ? (
                <button type="button" className={cn(btn.soft, "min-w-9 justify-center px-2")} title={agent.enabled ? "Pausar agente" : "Activar agente"} disabled={busyId === agent.id} onClick={() => void power(agent)}>
                  {agent.enabled ? <Pause size={15} aria-hidden /> : <Power size={15} aria-hidden />}
                  <span className="sr-only">{agent.enabled ? "Pausar" : "Activar"}</span>
                </button>
              ) : null}
              {canOperate && agent.enabled ? (
                <button type="button" className={btn.main} disabled={busyId === agent.id} onClick={() => void runNow(agent)}>
                  <Play size={15} aria-hidden />
                  {working(agent) ? "Trabajando…" : "Ejecutar ahora"}
                </button>
              ) : null}
            </>
          }
        />
        {aiNotice}
        {messages}
        <div className={cn(card, "mt-4 flex items-center gap-4 bg-gradient-to-r from-primary-subtle/80 to-card p-5")}>
          <AgentFace agent={agent} size={64} off={!agent.enabled} busy={working(agent)} />
          <div className="min-w-0">
            <p className="font-display text-[16px] font-bold">{state(agent)}</p>
            <p className="text-sm text-ink-2">
              {LEVELS[agent.autonomy].title} · {TIERS[agent.modelTier].label}
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            <div role="tablist" aria-label="Detalle del agente" className="flex gap-1 border-b border-border">
              {(
                [
                  ["actividad", "Actividad"],
                  ["propuestas", `Propuestas${mine.length ? ` (${mine.length})` : ""}`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  id={`pestana-${key}`}
                  aria-selected={detailTab === key}
                  aria-controls={`panel-${key}`}
                  onClick={() => setDetailTab(key)}
                  className={cn(
                    "-mb-px border-b-2 px-3 py-2 text-sm transition",
                    detailTab === key ? "border-primary font-semibold text-primary-text" : "border-transparent text-ink-2 hover:text-ink",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div role="tabpanel" id={`panel-${detailTab}`} aria-labelledby={`pestana-${detailTab}`} className="mt-4">
              {detailTab === "actividad" ? (
                done.length ? (
                  <ul className={cn(card, "divide-y divide-border")}>
                    {done.map((run) => (
                      <li key={run.id} className="px-5 py-4">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <Badge tone={STATUS_TONE[run.status] ?? "plain"}>{sentence(run.status)}</Badge>
                          <span className="text-[12.5px] text-ink-3">
                            {TRIGGER_LABEL[run.triggerType] ?? run.triggerType} · {when(run.startedAt)}
                          </span>
                          {run.tokensIn || run.tokensOut ? (
                            <span className="text-[12.5px] text-ink-3 tabular-nums">
                              {run.tokensIn}/{run.tokensOut} tokens · US$ {run.estimatedCostUsd.toFixed(3)}
                            </span>
                          ) : null}
                        </div>
                        {run.summary ? <p className="text-sm whitespace-pre-line">{run.summary}</p> : null}
                        <AgentTrace trace={run.trace} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className={cn(card, "px-6 py-10 text-center text-sm text-ink-3")}>Aún no hay trabajo registrado.</div>
                )
              ) : mine.length ? (
                <ul className="space-y-3">
                  {mine.map((proposal) => (
                    <ProposalCard
                      key={proposal.id}
                      proposal={proposal}
                      canOperate={canOperate}
                      busy={busyId === proposal.id}
                      onDecide={(p, d, e) => void decide(p, d, e)}
                    />
                  ))}
                </ul>
              ) : (
                <div className={cn(card, "px-6 py-10 text-center text-sm text-ink-3")}>No hay propuestas por decidir.</div>
              )}
            </div>
          </div>
          <div className="min-w-0 space-y-5">
            <Panel title="Su encargo">
              <p className="text-sm">{agent.mission || "Sin misión escrita."}</p>
              {agent.instructions ? (
                <p className="mt-3 border-t border-border pt-3 text-sm">
                  <span className="block text-[12.5px] text-ink-3">Indicaciones del estudio</span>
                  {agent.instructions}
                </p>
              ) : null}
              {agent.prompt ? <p className="mt-3 text-[12.5px] text-ink-3">Trabaja con instrucciones escritas a mano (modo Avanzado).</p> : null}
            </Panel>
            <Panel title="Cómo trabaja">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-[12.5px] text-ink-3">Autonomía</dt>
                  <dd>{LEVELS[agent.autonomy].title}</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-ink-3">Cuándo</dt>
                  <dd>
                    {whenText(agent)}. Hasta {plural(agent.dailyLimit, "vez", "veces")} al día.
                  </dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-ink-3">Historial</dt>
                  <dd>
                    {plural(done.length, "trabajo", "trabajos")}, {decided.filter((item) => item.status === "executed").length} propuestas aplicadas y{" "}
                    {decided.filter((item) => item.status === "rejected").length} descartadas
                  </dd>
                </div>
              </dl>
            </Panel>
            <Panel title="Lo que puede hacer">
              {actions.length ? (
                <ul className="space-y-1.5 text-sm">
                  {actions.map((action) => (
                    <li key={action} className="flex justify-between gap-3">
                      <span>{ACTION_TOOLS[action].title}</span>
                      <span className="shrink-0 text-[12.5px] text-ink-3">
                        {agent.autonomy === "observe"
                          ? "Solo avisa"
                          : agent.autonomy === "execute" && !ACTION_TOOLS[action].sensitive
                            ? "Lo hace solo"
                            : "Con aprobación"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-3">Solo avisa en su resumen.</p>
              )}
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-ink-2">Lo que consulta</summary>
                <ul className="mt-2 list-disc space-y-0.5 pl-5">
                  {reads.map((tool) => (
                    <li key={tool}>{READ_TOOLS[tool].title}</li>
                  ))}
                  {!reads.length ? <li>Nada por su cuenta</li> : null}
                </ul>
              </details>
            </Panel>
            {canManage ? (
              <div className="text-sm">
                {confirmArchive ? (
                  <div className={cn(card, "border-risk-high-line p-4")} role="alertdialog" aria-labelledby="archivar-titulo" aria-describedby="archivar-detalle">
                    <p id="archivar-titulo" className="font-semibold">
                      ¿Archivar a {agent.name}?
                    </p>
                    <p id="archivar-detalle" className="mt-1 text-[13px] text-ink-2">
                      Deja de trabajar y desaparece de la lista. Sus ejecuciones y propuestas se conservan.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className={cn(btn.danger, btn.sm)} disabled={busyId === agent.id} onClick={() => void archive(agent)}>
                        {busyId === agent.id ? "Archivando…" : "Sí, archivar"}
                      </button>
                      <button type="button" className={cn(btn.soft, btn.sm)} autoFocus onClick={() => setConfirmArchive(false)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="text-risk-high underline-offset-2 hover:underline" onClick={() => setConfirmArchive(true)}>
                    Archivar este agente
                  </button>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </Page>
    );
  }

  // ---------- Lista ----------

  const totals = runs.reduce(
    (sum, run) => ({ tokens: sum.tokens + run.tokensIn + run.tokensOut, cost: sum.cost + run.estimatedCostUsd }),
    { tokens: 0, cost: 0 },
  );

  return (
    <Page>
      <PageHeader
        title="Equipo IA"
        description="Agentes del estudio que revisan, avisan y proponen acciones; el abogado decide."
        actions={
          tab === "ejecuciones" && canManage ? (
            <button
              type="button"
              className={btn.soft}
              disabled={busyId === "ronda"}
              onClick={async () => {
                const data = await act<{ results: unknown[] }>(
                  "ronda",
                  () => fetch("/api/agents/daily-round", { method: "POST", credentials: "include" }),
                  "No se pudo correr la ronda diaria.",
                );
                if (data) setNotice(`Ronda diaria lista: ${plural(data.results.length, "agente revisado", "agentes revisados")}.`);
              }}
            >
              {busyId === "ronda" ? "Corriendo…" : "Correr ronda diaria"}
            </button>
          ) : canManage ? (
            <Link className={btn.main} href="/equipo-ia/nuevo">
              <Plus size={16} aria-hidden />
              Crear agente
            </Link>
          ) : null
        }
      />

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Secciones del Equipo IA">
        {(
          [
            ["agentes", "Agentes"],
            ["propuestas", `Propuestas (${pending.length})`],
            ["ejecuciones", "Ejecuciones y costos"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm transition",
              tab === id ? "bg-primary font-medium text-primary-fg" : "border border-border text-ink-2 hover:bg-surface-2 hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {aiNotice}
      {messages}

      {tab === "agentes" && (
        <div className="mt-5">
          {pending.length > 0 ? (
            <p className="mb-4 text-sm text-ink-2">
              {plural(pending.length, "propuesta espera", "propuestas esperan")} tu decisión.{" "}
              <button type="button" className="font-medium text-primary-text underline underline-offset-2" onClick={() => setTab("propuestas")}>
                Revisarlas
              </button>
            </p>
          ) : null}
          {status === "loading" ? <SkeletonCards count={3} label="Cargando agentes…" /> : null}
          {status === "error" ? <LoadError message="No se pudieron cargar tus agentes." onRetry={retry} /> : null}
          {status === "ready" && !agents.length ? (
            <div className={cn(card, "mb-4 p-5")}>
              <p className="font-display font-bold">Aún no tienes agentes propios</p>
              <p className="mt-1 text-sm text-ink-2">
                {canManage ? "Empieza con una de las plantillas de abajo o crea uno desde cero." : "Un socio o administrador puede activar una de estas plantillas para el estudio."}
              </p>
            </div>
          ) : null}
          {status === "ready" && agents.length ? (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => {
              const last = lastRun(agent);
              return (
                <li key={agent.id} data-agent-card className={cn(card, "flex flex-col p-5")}>
                  <div className="flex items-center gap-3">
                    <AgentFace agent={agent} size={48} off={!agent.enabled} busy={working(agent)} />
                    <div className="min-w-0">
                      <h2 className="font-display text-[16.5px] leading-tight font-bold">
                        <button type="button" className="text-left hover:underline" onClick={() => open(agent)}>
                          {agent.name}
                        </button>
                      </h2>
                      <p className="line-clamp-2 text-[13px] text-ink-3">
                        {agent.role ? `${agent.role} · ` : ""}
                        {agent.enabled ? LEVELS[agent.autonomy].title : "En pausa"}
                      </p>
                    </div>
                  </div>
                  <div className="my-3.5 flex-1 rounded-[14px] bg-surface-2 px-3.5 py-3 text-sm">
                    {last ? (
                      <>
                        <p className="mb-1 text-[12px] text-ink-3">Último trabajo, {when(last.startedAt)}</p>
                        <p className="line-clamp-3 whitespace-pre-line">{last.summary}</p>
                      </>
                    ) : (
                      <p className="line-clamp-4 text-ink-2">{agent.mission}</p>
                    )}
                  </div>
                  <p className="text-[13px] font-medium" aria-live="polite">
                    {state(agent)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {canOperate && agent.enabled ? (
                      <button type="button" className={cn(btn.main, btn.sm)} disabled={busyId === agent.id} onClick={() => void runNow(agent)}>
                        <Play size={14} aria-hidden />
                        {working(agent) ? "Trabajando…" : "Ejecutar"}
                      </button>
                    ) : null}
                    {canManage ? (
                      <Link className={cn(btn.soft, btn.sm)} href={`/equipo-ia/${encodeURIComponent(agent.id)}/editar`} aria-label={`Editar ${agent.name}`}>
                        <Pencil size={14} aria-hidden />
                        Editar
                      </Link>
                    ) : null}
                    {canManage ? (
                      <button
                        type="button"
                        className={cn(btn.soft, btn.sm)}
                        disabled={busyId === agent.id}
                        onClick={() => void power(agent)}
                        aria-label={`${agent.enabled ? "Pausar" : "Activar"} ${agent.name}`}
                      >
                        {agent.enabled ? "Pausar" : "Activar"}
                      </button>
                    ) : null}
                    <button type="button" className={cn(btn.ghost, btn.sm)} onClick={() => open(agent)} aria-label={`Abrir detalle de ${agent.name}`}>
                      Abrir
                    </button>
                  </div>
                </li>
              );
            })}
            {canManage ? (
              <li>
                <Link
                  href="/equipo-ia/nuevo"
                  className="flex h-full min-h-48 flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed border-border-strong p-5 text-center transition hover:border-primary"
                >
                  <Plus size={20} aria-hidden />
                  <b className="font-display font-bold">Crear un agente</b>
                  <span className="max-w-64 text-sm text-ink-3">Eliges qué mira, qué puede hacer, cuándo trabaja y cómo escribe.</span>
                </Link>
              </li>
            ) : null}
          </ul>
          ) : null}
          <AgentTemplates canManage={canManage} inUse={agents.map((agent) => agent.name)} />
        </div>
      )}

      {tab === "propuestas" && (
        <ul className="mt-5 space-y-3">
          {pending.length === 0 && <li className={cn(card, "p-5 text-sm text-ink-2")}>No hay propuestas pendientes.</li>}
          {pending.map((proposal) => {
            const owner = nameOf(proposal.agentId);
            return (
              <ProposalCard
                key={proposal.id}
                proposal={proposal}
                agent={owner ?? undefined}
                canOperate={canOperate}
                busy={busyId === proposal.id}
                onDecide={(p, d, e) => void decide(p, d, e)}
              />
            );
          })}
        </ul>
      )}

      {tab === "ejecuciones" && (
        <div className="mt-5">
          <p className="text-sm text-ink-2">
            {plural(runs.length, "ejecución", "ejecuciones")} · {totals.tokens.toLocaleString("es-PE")} tokens · US$ {totals.cost.toFixed(3)} estimados
          </p>
          <div className="mt-3 overflow-x-auto rounded-[20px] border border-border bg-card">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border text-[12.5px] text-ink-2">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Agente</th>
                  <th className="px-4 py-2.5 font-medium">Disparador</th>
                  <th className="px-4 py-2.5 font-medium">Estado</th>
                  <th className="px-4 py-2.5 font-medium">Resumen</th>
                  <th className="px-4 py-2.5 font-medium">Tokens</th>
                  <th className="px-4 py-2.5 font-medium">Costo estimado</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => {
                  const owner = nameOf(run.agentId);
                  const archived = owner && "archived" in owner && owner.archived;
                  return (
                    <tr key={run.id} className="border-b border-border align-top last:border-0">
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2">
                          {owner ? <AgentFace agent={owner} size={22} off={Boolean(archived)} /> : null}
                          <span>
                            {owner?.name ?? run.agentId}
                            {archived ? <span className="block text-[12px] text-ink-3">Archivado</span> : null}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {TRIGGER_LABEL[run.triggerType] ?? run.triggerType}
                        <span className="block text-[12px] text-ink-3">{when(run.startedAt)}</span>
                      </td>
                      <td className="px-4 py-3">{sentence(run.status)}</td>
                      <td className="max-w-[22rem] px-4 py-3">
                        <p className="line-clamp-3 whitespace-pre-line">{run.summary}</p>
                        <AgentTrace trace={run.trace} className="mt-1.5" />
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {run.tokensIn}/{run.tokensOut}
                      </td>
                      <td className="px-4 py-3 tabular-nums">US$ {run.estimatedCostUsd.toFixed(3)}</td>
                    </tr>
                  );
                })}
                {!runs.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-ink-3">
                      Aún no hay ejecuciones.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Page>
  );
}

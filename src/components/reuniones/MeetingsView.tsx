"use client";

import { useEffect, useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { casePrimaryLabel } from "@/lib/cases/display";
import { meetingExamples } from "@/lib/data/meetings";
import type { MeetingAnalysisResult, MeetingRecord } from "@/lib/meetings/types";
import type { Agreement } from "@/lib/modules/types";
import { useOps } from "@/lib/store/ops";
import { LoadError, SkeletonRows, type LoadStatus } from "@/components/ui/LoadState";
import { useWorkspace } from "@/lib/store/workspace";

type ExtensionTokenSummary = {
  id: string;
  label: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" });
}

export function MeetingsView() {
  const { cases, clients, activeMatter, setActiveMatterId } = useWorkspace();
  const { deadlines, setDeadlines } = useOps();
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [meetingsStatus, setMeetingsStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clientFilter, setClientFilter] = useState("todos");
  const [caseFilter, setCaseFilter] = useState("todos");
  const [title, setTitle] = useState("Reunión del estudio");
  const [text, setText] = useState(meetingExamples[0].text);
  const [analysis, setAnalysis] = useState<MeetingAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tokenOpen, setTokenOpen] = useState(false);
  const [tokenValue, setTokenValue] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Caso de la reunión abierta (no el caso activo de la pantalla) y si la minuta tiene ediciones sin guardar.
  const [meetingCaseId, setMeetingCaseId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tokens, setTokens] = useState<ExtensionTokenSummary[]>([]);

  async function loadMeetings() {
    const response = await fetch("/api/meetings", { credentials: "include" });
    if (!response.ok) {
      setError("No se pudo cargar el historial de reuniones.");
      return;
    }
    const data = (await response.json()) as { meetings: MeetingRecord[] };
    setMeetings(data.meetings);
  }

  async function loadTokens() {
    const response = await fetch("/api/extension/tokens", { credentials: "include" });
    if (!response.ok) {
      setError("No se pudieron cargar los tokens de la extensión.");
      return;
    }
    const data = (await response.json()) as { tokens: ExtensionTokenSummary[] };
    setTokens(data.tokens);
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/meetings", { credentials: "include" })
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setMeetingsStatus("error");
          return;
        }
        const data = (await response.json()) as { meetings: MeetingRecord[] };
        if (!cancelled) {
          setMeetings(data.meetings);
          setMeetingsStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) setMeetingsStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function revokeToken(id: string) {
    if (!window.confirm("¿Revocar este token? La extensión que lo use dejará de funcionar.")) return;
    const response = await fetch(`/api/extension/tokens?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "No se pudo revocar el token.");
      return;
    }
    setNotice("Token revocado.");
    await loadTokens();
  }

  const visible = useMemo(() => {
    return meetings.filter((item) => {
      if (clientFilter !== "todos" && item.clientId !== clientFilter) return false;
      if (caseFilter !== "todos" && item.caseId !== caseFilter) return false;
      return true;
    });
  }, [meetings, clientFilter, caseFilter]);

  function openMeeting(meeting: MeetingRecord) {
    if (dirty && !window.confirm("Hay cambios sin guardar en la minuta actual. ¿Descartarlos y abrir otra reunión?")) {
      return;
    }
    setSelectedId(meeting.id);
    setMeetingCaseId(meeting.caseId);
    setDirty(false);
    setError(null);
    setTitle(meeting.title);
    setText(meeting.transcript);
    if (meeting.caseId) setActiveMatterId(meeting.caseId);
    setAnalysis({
      summary: meeting.summary,
      minute: meeting.summary,
      agreements: meeting.agreements,
      risks: meeting.risks,
      questions: meeting.openQuestions,
      participants: meeting.participants,
      email: meeting.emailDraft,
      provider: "heuristic",
    });
  }

  async function analyze() {
    if (
      selectedId &&
      dirty &&
      !window.confirm("Reanalizar reemplazará la minuta, los acuerdos y el correo que editó. ¿Desea continuar?")
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const caseId = selectedId ? meetingCaseId : activeMatter.id;
    try {
      const response = await fetch("/api/meetings/analyze", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          persist: true,
          meetingId: selectedId ?? undefined,
          meeting: selectedId
            ? { title }
            : { title, caseId, source: "manual", status: "draft" },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo analizar la reunión.");
      setAnalysis(data.analysis);
      setDirty(false);
      if (data.meeting) {
        setSelectedId(data.meeting.id);
        setMeetingCaseId(data.meeting.caseId ?? null);
      }
      setNotice("Minuta generada y guardada como borrador.");
      await loadMeetings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo analizar la reunión.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdits() {
    if (!selectedId || !analysis) {
      setError("Primero analice o abra una reunión guardada.");
      return;
    }
    setError(null);
    const response = await fetch(`/api/meetings/${selectedId}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        transcript: text,
        summary: analysis.minute,
        agreements: analysis.agreements,
        risks: analysis.risks,
        openQuestions: analysis.questions,
        emailDraft: analysis.email,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || "No se pudo guardar la minuta.");
      return;
    }
    setDirty(false);
    setNotice("Cambios guardados.");
    await loadMeetings();
  }

  async function sendToRadar() {
    if (!analysis) return;
    setError(null);
    setNotice(null);
    // Los acuerdos van al caso de la reunión, no al caso activo de la pantalla.
    const caseId = selectedId ? meetingCaseId : activeMatter.id;
    const matter = cases.find((item) => item.id === caseId);
    if (!caseId) {
      setError("Esta reunión no tiene un caso asociado. Asígnele un caso antes de enviar acuerdos al radar.");
      return;
    }
    const created = [];
    const failures: string[] = [];
    for (const item of analysis.agreements.filter((agreement) => agreement.dueDate)) {
      const exists = deadlines.some(
        (deadline) => deadline.matterId === caseId && deadline.title === item.text && deadline.dueDate === item.dueDate,
      );
      if (exists) continue;
      try {
        const response = await fetch("/api/deadlines", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caseId,
            title: item.text,
            dueDate: item.dueDate,
            kind: "contractual",
            materia: matter?.area ?? "",
            source: "Acuerdo de reunión",
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          failures.push(`«${item.text.slice(0, 60)}»: ${data.error || `error ${response.status}`}`);
          continue;
        }
        created.push({
          id: data.deadline.id,
          matterId: caseId,
          title: item.text,
          dueDate: item.dueDate,
          kind: "contractual" as const,
          materia: matter?.area ?? "",
          source: "Acuerdo de reunión",
          done: false,
        });
      } catch {
        failures.push(`«${item.text.slice(0, 60)}»: sin conexión con el servidor`);
      }
    }
    if (created.length) setDeadlines([...created, ...deadlines]);
    if (failures.length) setError(`No se pudieron enviar ${failures.length} acuerdo(s): ${failures.join("; ")}`);
    setNotice(
      created.length
        ? `Se enviaron ${created.length} acuerdos al radar de plazos de ${matter ? casePrimaryLabel(matter) : "la reunión"}.`
        : failures.length
          ? null
          : "No hay acuerdos nuevos con fecha para enviar.",
    );
  }

  function updateAgreement(id: string, partial: Partial<Agreement>) {
    if (!analysis) return;
    setDirty(true);
    setAnalysis({
      ...analysis,
      agreements: analysis.agreements.map((item) => (item.id === id ? { ...item, ...partial } : item)),
    });
  }

  async function createToken() {
    const response = await fetch("/api/extension/tokens", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: "Chrome" }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "No se pudo generar el token.");
      return;
    }
    setTokenValue(data.token);
    setCopied(false);
    await loadTokens();
  }

  return (
    <Page>
      <PageHeader
        title="Notas y reuniones"
        description="Minutas y acuerdos. Alexia propone; el abogado decide."
        actions={
          <button
            type="button"
            aria-expanded={tokenOpen}
            className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-surface-2"
            onClick={() => {
              const next = !tokenOpen;
              setTokenOpen(next);
              if (next) void loadTokens();
            }}
          >
            Conectar extensión de Chrome
          </button>
        }
      />

      {tokenOpen && (
        <div className="mt-4 rounded-[12px] border border-border bg-card p-4 text-sm">
          <p>Genera un token y pégalo en el panel lateral de la extensión.</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-2">
            <li>Abre chrome://extensions y activa el modo desarrollador.</li>
            <li>Pulsa «Cargar descomprimida» y elige la carpeta chrome-extension.</li>
            <li>Abre el panel lateral, indica la URL de LexIA y pega el token.</li>
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg" onClick={() => void createToken()}>
              Generar token
            </button>
            {tokenValue && (
              <button
                type="button"
                className="rounded-md border border-border px-3 py-1.5 text-xs"
                onClick={async () => {
                  await navigator.clipboard.writeText(tokenValue);
                  setCopied(true);
                }}
              >
                {copied ? "Token copiado" : "Copiar token"}
              </button>
            )}
          </div>
          {tokenValue && (
            <>
              <p className="mt-2 break-all font-mono text-xs">{tokenValue}</p>
              <p className="mt-1 text-xs text-ink-3">Cópielo ahora: por seguridad no se vuelve a mostrar.</p>
            </>
          )}
          <h2 className="mt-4 text-xs font-medium">Mis tokens</h2>
          {tokens.length === 0 ? (
            <p className="mt-1 text-xs text-ink-2">No tiene tokens generados.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border rounded-md border border-border">
              {tokens.map((token) => (
                <li key={token.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                  <span>
                    <span className="font-medium">{token.label}</span>
                    <span className="text-ink-3">
                      {" "}
                      · creado {formatDateTime(token.createdAt)}
                      {" · "}
                      {token.lastUsedAt ? `último uso ${formatDateTime(token.lastUsedAt)}` : "sin uso"}
                    </span>
                  </span>
                  {token.revokedAt ? (
                    <span className="text-ink-3">Revocado {formatDateTime(token.revokedAt)}</span>
                  ) : (
                    <button
                      type="button"
                      className="rounded-md border border-border px-2 py-1 text-xs text-alto"
                      onClick={() => void revokeToken(token.id)}
                    >
                      Revocar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <select value={clientFilter} onChange={(event) => setClientFilter(event.target.value)} className="rounded-md border border-border bg-card px-2 py-2 text-sm">
          <option value="todos">Todos los clientes</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
        <select value={caseFilter} onChange={(event) => setCaseFilter(event.target.value)} className="max-w-full rounded-md border border-border bg-card px-2 py-2 text-sm">
          <option value="todos">Todos los casos</option>
          {cases.map((matter) => (
            <option key={matter.id} value={matter.id}>
              {casePrimaryLabel(matter)} · {matter.representedParty}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="min-w-0 rounded-[12px] border border-border bg-card">
          <p className="border-b border-border px-3 py-2 text-xs font-medium">Historial</p>
          {meetingsStatus === "loading" && !meetings.length ? (
            <SkeletonRows className="p-3" count={3} label="Cargando reuniones…" />
          ) : meetingsStatus === "error" && !meetings.length ? (
            <LoadError
              className="m-3"
              message="No se pudo cargar el historial."
              onRetry={() => {
                setMeetingsStatus("loading");
                setAttempt((value) => value + 1);
              }}
            />
          ) : visible.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-2">Aún no hay reuniones guardadas.</p>
          ) : (
            <ul>
              {visible.map((meeting) => {
                const matter = cases.find((item) => item.id === meeting.caseId);
                return (
                  <li key={meeting.id}>
                    <button type="button" className="block w-full border-b border-border px-3 py-2 text-left hover:bg-surface-2" onClick={() => openMeeting(meeting)}>
                      <p className="text-sm font-medium">{meeting.title}</p>
                      {matter ? <CaseIdentity matter={matter} compact /> : <p className="text-xs text-ink-3">Sin caso</p>}
                      <p className="mt-1 text-[12px] text-ink-3">
                        {meeting.source === "chrome_meet"
                          ? "Google Meet"
                          : meeting.source === "chrome_zoom"
                            ? "Zoom"
                            : meeting.source === "upload"
                              ? "Archivo"
                              : "Manual"}{" "}
                        · {meeting.status === "final" ? "Final" : "Borrador"}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2">
            {meetingExamples.map((example) => (
              <button
                key={example.id}
                type="button"
                className="rounded-md border border-border px-2.5 py-1.5 text-xs"
                onClick={() => {
                  if (dirty && !window.confirm("Hay cambios sin guardar en la minuta actual. ¿Descartarlos?")) return;
                  setActiveMatterId(example.matterId);
                  setTitle(example.title);
                  setText(example.text);
                  setSelectedId(null);
                  setMeetingCaseId(null);
                  setAnalysis(null);
                  setDirty(false);
                }}
              >
                {example.title}
              </button>
            ))}
          </div>
          <input value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm" />
          <textarea value={text} onChange={(event) => setText(event.target.value)} className="min-h-40 w-full rounded-md border border-border px-3 py-2 text-sm" aria-label="Notas de la reunión" />
          {error && <p className="text-sm text-alto">{error}</p>}
          {notice && <p className="text-sm text-bajo">{notice}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg" disabled={busy} onClick={() => void analyze()}>
              {busy ? "Analizando…" : "Analizar con IA"}
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => void saveEdits()}>
              Guardar cambios
            </button>
          </div>

          {analysis && (
            <div className="space-y-4">
              <label className="block text-sm">
                Minuta
                <textarea value={analysis.minute} onChange={(event) => { setDirty(true); setAnalysis({ ...analysis, minute: event.target.value, summary: event.target.value }); }} className="mt-1 min-h-28 w-full rounded-md border border-border px-3 py-2 text-sm" />
              </label>
              <div>
                <h2 className="text-sm font-medium">Acuerdos</h2>
                <ul className="mt-2 space-y-2">
                  {analysis.agreements.map((item) => (
                    <li key={item.id} className="grid gap-2 rounded-md border border-border p-2 md:grid-cols-[1fr_140px_140px]">
                      <input value={item.text} onChange={(event) => updateAgreement(item.id, { text: event.target.value })} className="rounded-md border border-border px-2 py-1 text-sm" />
                      <input value={item.owner} onChange={(event) => updateAgreement(item.id, { owner: event.target.value })} className="rounded-md border border-border px-2 py-1 text-sm" />
                      <input type="date" value={item.dueDate} onChange={(event) => updateAgreement(item.id, { dueDate: event.target.value })} className="rounded-md border border-border px-2 py-1 text-sm" />
                    </li>
                  ))}
                </ul>
              </div>
              <label className="block text-sm">
                Borrador de correo
                <textarea value={analysis.email} onChange={(event) => { setDirty(true); setAnalysis({ ...analysis, email: event.target.value }); }} className="mt-1 min-h-28 w-full rounded-md border border-border px-3 py-2 text-sm" />
              </label>
              <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg" onClick={() => void sendToRadar()}>
                Enviar acuerdos al radar de plazos
              </button>
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}

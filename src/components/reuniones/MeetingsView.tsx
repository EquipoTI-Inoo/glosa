"use client";

import { useEffect, useMemo, useState } from "react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { casePrimaryLabel } from "@/lib/cases/display";
import { meetingExamples } from "@/lib/data/meetings";
import type { MeetingAnalysisResult, MeetingRecord } from "@/lib/meetings/types";
import type { Agreement } from "@/lib/modules/types";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";

export function MeetingsView() {
  const { cases, clients, activeMatter, setActiveMatterId } = useWorkspace();
  const { deadlines, setDeadlines } = useOps();
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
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

  async function loadMeetings() {
    const response = await fetch("/api/meetings", { credentials: "include" });
    if (!response.ok) return;
    const data = (await response.json()) as { meetings: MeetingRecord[] };
    setMeetings(data.meetings);
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/meetings", { credentials: "include" }).then(async (response) => {
      if (!response.ok || cancelled) return;
      const data = (await response.json()) as { meetings: MeetingRecord[] };
      if (!cancelled) setMeetings(data.meetings);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    return meetings.filter((item) => {
      if (clientFilter !== "todos" && item.clientId !== clientFilter) return false;
      if (caseFilter !== "todos" && item.caseId !== caseFilter) return false;
      return true;
    });
  }, [meetings, clientFilter, caseFilter]);

  function openMeeting(meeting: MeetingRecord) {
    setSelectedId(meeting.id);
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
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/meetings/analyze", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          persist: true,
          meeting: {
            id: selectedId ?? undefined,
            title,
            caseId: activeMatter.id,
            clientId: activeMatter.clientId,
            source: "manual",
            status: "draft",
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo analizar la reunión.");
      setAnalysis(data.analysis);
      if (data.meeting) setSelectedId(data.meeting.id);
      setNotice("Minuta generada y guardada como borrador.");
      await loadMeetings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo analizar la reunión.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdits() {
    if (!selectedId || !analysis) return;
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
      const data = await response.json();
      setError(data.error || "No se pudo guardar la minuta.");
      return;
    }
    setNotice("Cambios guardados.");
    await loadMeetings();
  }

  async function sendToRadar() {
    if (!analysis) return;
    const created = [];
    for (const item of analysis.agreements.filter((agreement) => agreement.dueDate)) {
      const exists = deadlines.some(
        (deadline) => deadline.matterId === activeMatter.id && deadline.title === item.text && deadline.dueDate === item.dueDate,
      );
      if (exists) continue;
      const response = await fetch("/api/deadlines", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: activeMatter.id,
          title: item.text,
          dueDate: item.dueDate,
          kind: "contractual",
          materia: activeMatter.area,
          source: "Acuerdo de reunión",
        }),
      });
      if (response.ok) {
        const data = await response.json();
        created.push({
          id: data.deadline.id,
          matterId: activeMatter.id,
          title: item.text,
          dueDate: item.dueDate,
          kind: "contractual" as const,
          materia: activeMatter.area,
          source: "Acuerdo de reunión",
          done: false,
        });
      }
    }
    if (created.length) setDeadlines([...created, ...deadlines]);
    setNotice(created.length ? `Se enviaron ${created.length} acuerdos al radar de plazos.` : "No hay acuerdos con fecha para enviar.");
  }

  function updateAgreement(id: string, partial: Partial<Agreement>) {
    if (!analysis) return;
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
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto px-4 py-5 pb-24 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Notas y reuniones</h1>
          <p className="mt-1 text-sm text-ink-2">Historial real de minutas. Alexia propone; el abogado revisa y decide.</p>
        </div>
        <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setTokenOpen((value) => !value)}>
          Conectar extensión de Chrome
        </button>
      </div>

      {tokenOpen && (
        <div className="mt-4 rounded-[12px] border border-border bg-card p-4 text-sm">
          <p>Genere un token personal, cópielo y péguelo en el panel lateral de la extensión.</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink-2">
            <li>Abra chrome://extensions y active el modo desarrollador.</li>
            <li>Pulse «Cargar descomprimida» y elija la carpeta chrome-extension del repositorio.</li>
            <li>Abra el panel lateral, indique la URL de LexIA y pegue el token.</li>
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
          {tokenValue && <p className="mt-2 break-all font-mono text-xs">{tokenValue}</p>}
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
          {visible.length === 0 ? (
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
                      <p className="mt-1 text-[11px] text-ink-3">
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
                  setActiveMatterId(example.matterId);
                  setTitle(example.title);
                  setText(example.text);
                  setSelectedId(null);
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
                <textarea value={analysis.minute} onChange={(event) => setAnalysis({ ...analysis, minute: event.target.value, summary: event.target.value })} className="mt-1 min-h-28 w-full rounded-md border border-border px-3 py-2 text-sm" />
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
                <textarea value={analysis.email} onChange={(event) => setAnalysis({ ...analysis, email: event.target.value })} className="mt-1 min-h-28 w-full rounded-md border border-border px-3 py-2 text-sm" />
              </label>
              <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg" onClick={() => void sendToRadar()}>
                Enviar acuerdos al radar de plazos
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

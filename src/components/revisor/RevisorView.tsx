"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { readSession } from "@/lib/auth/session";
import { citationsFromIds } from "@/lib/citations";
import { sampleContracts } from "@/lib/data/sample-contracts";
import { applyFinding, canApplyAutomatically, reviewContract, severityLabel } from "@/lib/review/engine";
import { cn } from "@/lib/cn";
import { Check, GripVertical, History, RotateCcw, ScanSearch, Upload, X } from "lucide-react";
import { IconButton, iconControlClass } from "@/components/ui/IconButton";
import { ExamplesMenu } from "@/components/revisor/ExamplesMenu";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { clearEditorDraft, WordEditor } from "@/components/editor/WordEditor";
import { useWorkspace } from "@/lib/store/workspace";
import type { Finding } from "@/lib/types";

const HISTORY_KEY = "lexia.review.history";

type ReviewHistoryEntry = {
  id: string;
  at: string;
  label: string;
  summary: string;
  text: string;
  findings: Finding[];
};

function Diff({ original, proposed, action }: { original: string; proposed: string; action?: Finding["action"] }) {
  if (action === "delete" || !proposed.trim()) {
    return (
      <div className="mt-2 grid gap-2 text-xs">
        <p className="rounded-md bg-alto-soft px-2 py-1.5 text-alto line-through">{original}</p>
        <p className="rounded-md bg-bajo-soft px-2 py-1.5 text-bajo">Se eliminará este pasaje del documento.</p>
      </div>
    );
  }
  if (action === "manual") {
    return (
      <div className="mt-2 grid gap-2 text-xs">
        <p className="rounded-md bg-alto-soft px-2 py-1.5 text-alto">{original}</p>
        <p className="rounded-md bg-surface-2 px-2 py-1.5 text-ink-2">Indicación para el abogado (no se inserta): {proposed}</p>
      </div>
    );
  }
  return (
    <div className="mt-2 grid gap-2 text-xs">
      <p className="rounded-md bg-alto-soft px-2 py-1.5 text-alto line-through">{original}</p>
      <p className="rounded-md bg-bajo-soft px-2 py-1.5 text-bajo">{proposed}</p>
    </div>
  );
}

const SPLIT_KEY = "lexia:revisor-split";
const SPLIT_DEFAULT = 50;
const SPLIT_MIN = 30;
const SPLIT_MAX = 72;

function clampSplit(value: number) {
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, Math.round(value)));
}

function historyStorageKey() {
  const session = typeof window !== "undefined" ? readSession() : null;
  return session ? `${HISTORY_KEY}:${session.firmId}:${session.id}` : HISTORY_KEY;
}

export function RevisorView() {
  const { setSource, activeMatter } = useWorkspace();
  const [text, setText] = useState(sampleContracts[0].text);
  const [editorKey, setEditorKey] = useState(0);
  const [findings, setFindings] = useState<Finding[]>(() => reviewContract(sampleContracts[0].text));
  const [activeId, setActiveId] = useState<string | null>(findings[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // Id de la revisión guardada en el servidor (null mientras solo hay un análisis local de ejemplo).
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [history, setHistory] = useState<ReviewHistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const historySeq = useRef(0);
  const [applyNote, setApplyNote] = useState<string | null>(null);
  // Porcentaje del ancho que ocupa el editor en escritorio; el resto es para los hallazgos.
  const [split, setSplit] = useState(SPLIT_DEFAULT);
  const [dragging, setDragging] = useState(false);
  const splitRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const stored = Number(localStorage.getItem(SPLIT_KEY));
      if (Number.isFinite(stored) && stored > 0) setSplit(clampSplit(stored));
    } catch {
      /* preferencia opcional */
    }
  }, []);

  function commitSplit(value: number) {
    const next = clampSplit(value);
    setSplit(next);
    try {
      localStorage.setItem(SPLIT_KEY, String(next));
    } catch {
      /* preferencia opcional */
    }
  }

  function splitFromPointer(clientX: number) {
    const rect = splitRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return split;
    return clampSplit(((clientX - rect.left) / rect.width) * 100);
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(historyStorageKey());
        if (raw) {
          const parsed = JSON.parse(raw) as ReviewHistoryEntry[];
          if (Array.isArray(parsed)) setHistory(parsed);
        }
      } catch {
        /* historial opcional */
      }
    }, 0);
    return () => window.clearTimeout(handle);
  }, []);

  function remember(label: string, nextFindings: Finding[], nextText: string) {
    const entry: ReviewHistoryEntry = {
      id: "rev-" + String((historySeq.current += 1)),
      at: new Date().toISOString(),
      label,
      summary: nextFindings.length + " hallazgos · " + nextFindings.filter((item) => item.severity === "alto").length + " de severidad alta",
      text: nextText,
      findings: nextFindings,
    };
    setHistory((current) => {
      const next = [entry, ...current].slice(0, 20);
      try {
        localStorage.setItem(historyStorageKey(), JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const active = findings.find((item) => item.id === activeId) ?? null;
  const openCount = findings.filter((item) => item.status === "abierto").length;

  /** Guarda en el servidor el estado y el texto editado del hallazgo. */
  async function persistFinding(finding: Finding, patch: { status?: Finding["status"]; proposed?: string }) {
    if (!reviewId) return;
    try {
      const response = await fetch("/api/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reviewId, findingId: finding.id, ...patch }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "No se pudo guardar el hallazgo en el servidor.");
      }
    } catch {
      setError("No hay conexión con el servidor; el cambio del hallazgo no se guardó.");
    }
  }

  async function analyze(nextText = text) {
    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: nextText, caseId: activeMatter.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo revisar el contrato");
        return;
      }
      setFindings(data.findings);
      setReviewId(typeof data.reviewId === "string" ? data.reviewId : null);
      setDrafts({});
      setActiveId(data.findings[0]?.id ?? null);
      setError(null);
      remember("Revisión del documento", data.findings, nextText);
    } catch {
      setError("No hay conexión con el servidor.");
    }
  }

  async function onUpload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/extract", { method: "POST", body: form, credentials: "include" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "No se pudo leer el archivo");
      return;
    }
    clearEditorDraft("revisor");
    setText(data.text);
    setEditorKey((value) => value + 1);
    await analyze(data.text);
  }

  function apply(finding: Finding) {
    const proposed = drafts[finding.id] ?? finding.proposed;
    const candidate = { ...finding, proposed };
    const edited = drafts[finding.id] !== undefined && drafts[finding.id] !== finding.proposed;
    if (!edited && !canApplyAutomatically(candidate, proposed)) {
      setApplyNote("Esta observación es una indicación para el abogado. Escribe una redacción de reemplazo antes de aplicarla; la indicación no se inserta en el contrato.");
      return;
    }
    const next = applyFinding(text, edited ? { ...candidate, action: proposed.trim() ? "replace" : "delete" } : candidate);
    if (next === text) {
      setApplyNote("No se encontró el pasaje original en el documento; no se modificó el texto.");
      return;
    }
    setApplyNote(null);
    clearEditorDraft("revisor");
    setText(next);
    setEditorKey((value) => value + 1);
    setFindings((current) =>
      current.map((item) => (item.id === finding.id ? { ...item, proposed, status: "aplicado" } : item)),
    );
    void persistFinding(finding, { status: "aplicado", proposed });
  }

  function discard(finding: Finding) {
    setFindings((current) =>
      current.map((item) => (item.id === finding.id ? { ...item, status: "descartado" } : item)),
    );
    void persistFinding(finding, { status: "descartado" });
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 lg:px-8">
        <h1 className="mr-auto font-serif text-[22px] leading-tight sm:text-2xl">Revisor y redline</h1>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
        <ExamplesMenu
          items={sampleContracts}
          onSelect={(id) => {
            const contract = sampleContracts.find((item) => item.id === id);
            if (!contract) return;
            clearEditorDraft("revisor");
            setText(contract.text);
            setEditorKey((value) => value + 1);
            const next = reviewContract(contract.text);
            remember(contract.name, next, contract.text);
            setReviewId(null);
            setFindings(next);
            setActiveId(next[0]?.id ?? null);
          }}
        />
        <label
          title="Subir archivo"
          className={cn(iconControlClass, "cursor-pointer border-line bg-surface text-ink hover:bg-surface-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary")}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Subir archivo</span>
          <input
            type="file"
            className="sr-only"
            accept=".txt,.md,.pdf,.docx"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onUpload(file);
            }}
          />
        </label>
        <IconButton
          label="Historial de revisiones"
          title={`Historial de revisiones (${history.length})`}
          aria-label={`Historial de revisiones (${history.length})`}
          icon={<History />}
          badge={history.length}
          variant={historyOpen ? "active" : "default"}
          aria-expanded={historyOpen}
          onClick={() => {
            if (!historyOpen) {
              try {
                const raw = localStorage.getItem(historyStorageKey());
                if (raw) setHistory(JSON.parse(raw) as ReviewHistoryEntry[]);
              } catch {
                /* historial opcional */
              }
            }
            setHistoryOpen((value) => !value);
          }}
        />
        <IconButton data-tour="revisor-revisar" label="Revisar contrato" variant="primary" icon={<ScanSearch />} text="Revisar" onClick={() => void analyze()} />
        <SaveToCase kind="escrito" title="Contrato revisado" body={text} href="/revisor" linkContext />
        </div>
      </div>
      {error && <p className="px-4 py-2 text-sm text-alto">{error}</p>}
      {historyOpen && (
        <section className="border-b border-line px-4 py-3 lg:px-8" aria-label="Historial de revisiones">
          <h2 className="text-sm font-medium">Historial de revisiones</h2>
          {history.length === 0 ? (
            <p className="mt-2 text-xs text-ink-2">Todavía no hay revisiones guardadas en esta sesión.</p>
          ) : (
            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
              {history.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-surface-2"
                    onClick={() => {
                      clearEditorDraft("revisor");
                      setText(entry.text);
                      setEditorKey((value) => value + 1);
                      setFindings(entry.findings);
                      setActiveId(entry.findings[0]?.id ?? null);
                      setReviewId(null);
                      setHistoryOpen(false);
                    }}
                  >
                    <span className="font-medium">{entry.label}</span>
                    <span className="text-ink-2"> · {new Date(entry.at).toLocaleString("es-PE", { timeZone: "America/Lima" })} · {entry.summary}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {applyNote && <p className="px-4 py-2 text-sm text-medio" role="status">{applyNote}</p>}
      <div
        ref={splitRef}
        className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden", dragging && "select-none lg:cursor-col-resize")}
        style={{ "--revisor-split": `${split}%` } as CSSProperties}
      >
        <section className="flex min-h-[46vh] min-w-0 flex-col border-b border-line lg:min-h-0 lg:w-[var(--revisor-split)] lg:shrink-0 lg:border-b-0">
          <div className="border-b border-line px-4 py-2 text-xs text-ink-2">
            Documento · {openCount} hallazgos abiertos
            {active ? ` · pasaje: ${active.location}` : ""}
          </div>
          <div className="min-h-0 flex-1">
            <WordEditor
              key={editorKey}
              docId="revisor"
              title="Contrato revisado"
              initialText={text}
              onChange={({ text: next }) => setText(next)}
              allowExpand
            />
          </div>
        </section>
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Ajustar espacio entre documento y hallazgos"
          aria-valuenow={split}
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuetext={`Documento ${split} %, hallazgos ${100 - split} %`}
          title="Arrastra para ajustar · doble clic: 50/50"
          className={cn(
            "group relative hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center border-x border-line bg-surface-2/60 outline-none before:absolute before:inset-y-0 before:-left-1.5 before:-right-1.5 before:content-[''] transition-colors hover:bg-[var(--dorado)]/30 focus-visible:bg-[var(--dorado)]/40 lg:flex",
            dragging && "bg-[var(--dorado)]/40",
          )}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
          }}
          onPointerMove={(event) => {
            if (!dragging) return;
            setSplit(splitFromPointer(event.clientX));
          }}
          onPointerUp={(event) => {
            if (!dragging) return;
            setDragging(false);
            event.currentTarget.releasePointerCapture(event.pointerId);
            commitSplit(splitFromPointer(event.clientX));
          }}
          onPointerCancel={() => {
            setDragging(false);
            commitSplit(split);
          }}
          onDoubleClick={() => commitSplit(SPLIT_DEFAULT)}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 10 : 2;
            let next: number | null = null;
            if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = split - step;
            else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = split + step;
            else if (event.key === "Home") next = SPLIT_MIN;
            else if (event.key === "End") next = SPLIT_MAX;
            else if (event.key === "Enter") next = SPLIT_DEFAULT;
            if (next === null) return;
            event.preventDefault();
            commitSplit(next);
          }}
        >
          <GripVertical className="h-3 w-3 shrink-0 text-ink-3 group-hover:text-ink" aria-hidden="true" />
        </div>
        <section className="min-h-[46vh] min-w-0 overflow-y-auto p-4 lg:min-h-0 lg:flex-1">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h2 className="text-[15px] font-medium text-ink">Hallazgos detectados</h2>
            <span className="text-[12px] text-ink-3">{findings.length} observaciones</span>
          </div>
          <ul className="mt-3 space-y-3">
            {findings.map((finding) => (
              <li key={finding.id}>
                <article
                  className={cn(
                    "rounded-[12px] border p-3",
                    finding.id === activeId ? "border-primary" : "border-line",
                    finding.status !== "abierto" && "opacity-70",
                  )}
                >
                  <button type="button" className="w-full text-left" onClick={() => setActiveId(finding.id)}>
                    <span
                      className={cn(
                        "inline-block rounded-[12px] px-2 py-0.5 text-[12px] font-semibold",
                        finding.severity === "alto" && "bg-alto-soft text-alto",
                        finding.severity === "medio" && "bg-medio-soft text-medio",
                        finding.severity === "bajo" && "bg-bajo-soft text-bajo",
                      )}
                    >
                      {severityLabel(finding.severity)}
                    </span>
                    <span className="ml-2 text-sm font-medium">{finding.title}</span>
                    <span className="mt-1 block text-xs text-ink-2">{finding.location}</span>
                    <span className="mt-2 block text-sm leading-6">{finding.explanation}</span>
                  </button>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {citationsFromIds(finding.citationIds).map((citation, index) => (
                      <button
                        key={citation.id}
                        type="button"
                        className="rounded bg-tinta-subtle px-1.5 py-0.5 text-[12px] text-tinta"
                        onClick={() => setSource(citation)}
                      >
                        [{index + 1}] {citation.locator}
                      </button>
                    ))}
                  </div>
                  {finding.status === "abierto" && (
                    <>
                      <Diff original={finding.original} proposed={drafts[finding.id] ?? finding.proposed} action={drafts[finding.id] !== undefined && drafts[finding.id] !== finding.proposed ? undefined : finding.action} />
                      <label className="mt-2 block text-xs text-ink-2">
                        Texto de la corrección
                        <textarea
                          value={drafts[finding.id] ?? finding.proposed}
                          onChange={(event) =>
                            setDrafts((current) => ({ ...current, [finding.id]: event.target.value }))
                          }
                          onBlur={(event) => {
                            if (event.target.value !== finding.proposed) {
                              void persistFinding(finding, { proposed: event.target.value });
                            }
                          }}
                          className="mt-1 min-h-20 w-full rounded-md border border-line px-2 py-1.5 text-sm text-ink"
                        />
                      </label>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-xs text-primary-fg sm:h-8"
                          onClick={() => apply(finding)}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Aplicar corrección
                        </button>
                        <IconButton
                          label="Restaurar sugerencia"
                          icon={<RotateCcw />}
                          onClick={() =>
                            setDrafts((current) => {
                              const next = { ...current };
                              delete next[finding.id];
                              return next;
                            })
                          }
                        />
                        <IconButton label="Descartar hallazgo" icon={<X />} onClick={() => discard(finding)} />
                      </div>
                    </>
                  )}
                  {finding.status !== "abierto" && (
                    <p className="mt-2 text-xs text-ink-2">
                      {finding.status === "aplicado" ? "Corrección aplicada." : "Hallazgo descartado."}
                    </p>
                  )}
                </article>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

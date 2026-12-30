"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSearch, GitCompare, FileUp, Send, CheckCircle2, Library } from "lucide-react";
import { DemoBadge, Page, PageHeader } from "@/components/ui/PageHeader";
import {
  analyzeDocument,
  compareDocuments,
  sampleAssistantDocs,
  seedDocRequests,
  type DocRequestItem,
} from "@/lib/modules/doc-assistant";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { useWorkspace } from "@/lib/store/workspace";

type TabKey = "analizar" | "comparar" | "solicitar";

export function DocAssistantView() {
  const router = useRouter();
  const { setPendingPrompt } = useWorkspace();
  const [tab, setTab] = useState<TabKey>("analizar");

  // Tab 1: Analizar y extraer
  const [docTitle, setDocTitle] = useState(sampleAssistantDocs[0].title);
  const [docText, setDocText] = useState(sampleAssistantDocs[0].text);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Tab 2: Comparar
  const [textA, setTextA] = useState(sampleAssistantDocs[0].text);
  const [textB, setTextB] = useState(sampleAssistantDocs[1].text);

  // Tab 3: Solicitar documento faltante
  const [requests, setRequests] = useState<DocRequestItem[]>(seedDocRequests);
  const [reqKind, setReqKind] = useState<DocRequestItem["docKind"]>("Jurisprudencia");
  const [reqRef, setReqRef] = useState("");
  const [reqOrgan, setReqOrgan] = useState("");
  const [reqNotes, setReqNotes] = useState("");
  const [reqSent, setReqSent] = useState(false);

  const analysis = useMemo(() => analyzeDocument(docText, docTitle), [docText, docTitle]);
  const comparison = useMemo(() => compareDocuments(textA, textB), [textA, textB]);

  async function handleFileUpload(file: File, target: "main" | "A" | "B") {
    setUploadError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: form, credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error ?? "No se pudo leer el archivo.");
        return;
      }
      const extracted = String(data.text ?? "");
      if (target === "main") {
        setDocTitle(file.name);
        setDocText(extracted);
      } else if (target === "A") {
        setTextA(extracted);
      } else {
        setTextB(extracted);
      }
    } catch {
      setUploadError("Error al procesar el archivo. Admite PDF, DOCX y TXT.");
    } finally {
      setUploading(false);
    }
  }

  function submitDocRequest(event: React.FormEvent) {
    event.preventDefault();
    if (!reqRef.trim()) return;
    const item: DocRequestItem = {
      id: `req-${Date.now()}`,
      docKind: reqKind,
      reference: reqRef.trim(),
      organ: reqOrgan.trim() || "Por confirmar",
      notes: reqNotes.trim() || "Sin observaciones adicionales.",
      requestedAt: new Date().toISOString().slice(0, 10),
      status: "En búsqueda (6 h hábiles)",
    };
    setRequests((prev) => [item, ...prev]);
    setReqRef("");
    setReqOrgan("");
    setReqNotes("");
    setReqSent(true);
    setTimeout(() => setReqSent(false), 3500);
  }

  function sendSummaryToChat() {
    setPendingPrompt(
      `Profundiza el análisis de "${analysis.title}". Resumen: ${analysis.summary} Normas citadas: ${analysis.norms.join(", ") || "ninguna"}.`,
    );
    router.push("/chat");
  }

  return (
    <Page>
      <PageHeader
        title="Asistente documental"
        badge={<DemoBadge />}
        description="Resume, extrae datos o compara versiones de un documento."
      />

      <div role="tablist" aria-label="Modos del asistente documental" className="mt-5 flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "analizar" as const, label: "Resumir y extraer datos", icon: FileSearch },
          { id: "comparar" as const, label: "Comparar versiones", icon: GitCompare },
          { id: "solicitar" as const, label: "Solicitar documento", icon: Send },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              tab === id
                ? "bg-primary text-primary-fg"
                : "border border-border bg-card text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {uploadError && (
        <p role="alert" className="mt-3 rounded-md border border-risk-high-line bg-risk-high-soft px-3 py-2 text-xs text-risk-high">
          {uploadError}
        </p>
      )}

      {tab === "analizar" && (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.15fr]">
          <section className="rounded-[12px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium">Documento de entrada</h2>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-ink hover:bg-surface-2">
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploading ? "Leyendo…" : "Subir PDF / DOCX / TXT"}
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f, "main");
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="mt-3">
              <ActionMenu
                label="Cargar un documento de ejemplo"
                menuLabel="Documentos de ejemplo"
                icon={<Library />}
                text="Ejemplos"
                align="start"
                items={sampleAssistantDocs.map((sample) => ({
                  id: sample.id,
                  name: sample.title.split("—")[1]?.trim() ?? sample.title,
                }))}
                onSelect={(id) => {
                  const sample = sampleAssistantDocs.find((item) => item.id === id);
                  if (!sample) return;
                  setDocTitle(sample.title);
                  setDocText(sample.text);
                }}
              />
            </div>

            <label className="mt-3 block text-xs text-ink-2">
              Título del documento
              <input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-ink"
              />
            </label>

            <label className="mt-3 block text-xs text-ink-2">
              Texto extraído o pegado
              <textarea
                rows={13}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface p-3 text-xs leading-5 text-ink"
              />
            </label>
          </section>

          <section className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <article className="rounded-[12px] border border-border bg-card p-3">
                <p className="text-[12px] text-ink-2">Palabras</p>
                <p className="mt-1 font-serif text-2xl tabular-nums">{analysis.wordCount}</p>
              </article>
              <article className="rounded-[12px] border border-border bg-card p-3">
                <p className="text-[12px] text-ink-2">Lectura estimada</p>
                <p className="mt-1 font-serif text-2xl tabular-nums">{analysis.wordCount === 0 ? "—" : analysis.readingMinutes + " min"}</p>
              </article>
              <article className="rounded-[12px] border border-border bg-card p-3">
                <p className="text-[12px] text-ink-2">Normas detectadas</p>
                <p className="mt-1 font-serif text-2xl tabular-nums">{analysis.norms.length}</p>
              </article>
            </div>

            <article className="rounded-[12px] border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Resumen ejecutivo</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={sendSummaryToChat}
                    disabled={analysis.wordCount === 0}
                    className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-xs text-primary-fg disabled:cursor-not-allowed disabled:opacity-50 sm:h-8"
                  >
                    Consultar en chat
                  </button>
                  <SaveToCase
                    kind="escrito"
                    title={`Resumen · ${analysis.title}`}
                    body={analysis.summary}
                    href="/asistente-documental"
                    disabled={analysis.wordCount === 0}
                  />
                </div>
              </div>
              {analysis.structured ? (
                <dl className="mt-3 grid gap-2 text-sm leading-6 text-ink sm:grid-cols-[140px_1fr]">
                  <dt className="text-xs font-semibold text-ink-2">Tipo</dt>
                  <dd>{analysis.structured.docType}</dd>
                  <dt className="text-xs font-semibold text-ink-2">Partes</dt>
                  <dd>{analysis.structured.parties.length ? analysis.structured.parties.join("; ") : "No identificadas en el texto"}</dd>
                  <dt className="text-xs font-semibold text-ink-2">Objeto</dt>
                  <dd>{analysis.structured.object ?? "No identificado"}</dd>
                  <dt className="text-xs font-semibold text-ink-2">Plazo</dt>
                  <dd>{analysis.structured.term ?? "No identificado"}</dd>
                  <dt className="text-xs font-semibold text-ink-2">Montos</dt>
                  <dd>{analysis.structured.amounts.length ? analysis.structured.amounts.join(", ") : "Sin montos detectados"}</dd>
                  <dt className="text-xs font-semibold text-ink-2">Obligaciones clave</dt>
                  <dd>
                    {analysis.structured.keyObligations.length ? (
                      <ul className="list-disc space-y-1 pl-4">
                        {analysis.structured.keyObligations.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      "Sin obligaciones destacadas"
                    )}
                  </dd>
                </dl>
              ) : (
                <p className="mt-2 text-sm leading-6 text-ink-3">Pega o sube un documento para generar el resumen.</p>
              )}
            </article>

            <article className="rounded-[12px] border border-border bg-card p-4">
              <h2 className="text-sm font-medium">Extracción estructurada</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-ink-2">Partes identificadas</h3>
                  <ul className="mt-1 space-y-1 text-xs text-ink">
                    {analysis.parties.length ? analysis.parties.map((p) => <li key={p}>• {p}</li>) : <li className="text-ink-3">Sin coincidencias</li>}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-ink-2">Fechas detectadas</h3>
                  <ul className="mt-1 space-y-1 text-xs text-ink">
                    {analysis.dates.length ? analysis.dates.map((d) => <li key={d}>• {d}</li>) : <li className="text-ink-3">Sin coincidencias</li>}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-ink-2">Montos y cuantías</h3>
                  <ul className="mt-1 space-y-1 text-xs text-ink">
                    {analysis.amounts.length ? analysis.amounts.map((m) => <li key={m}>• {m}</li>) : <li className="text-ink-3">Sin coincidencias</li>}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-ink-2">Normas citadas</h3>
                  <ul className="mt-1 space-y-1 text-xs text-tinta">
                    {analysis.norms.length ? analysis.norms.map((n) => <li key={n}>• {n}</li>) : <li className="text-ink-3">Sin coincidencias</li>}
                  </ul>
                </div>
              </div>
            </article>

            <article className="rounded-[12px] border border-border bg-card p-4">
              <h2 className="text-sm font-medium">Obligaciones y cláusulas clave</h2>
              <ul className="mt-2 space-y-2 text-xs leading-5 text-ink">
                {analysis.obligations.length ? (
                  analysis.obligations.map((ob, idx) => (
                    <li key={idx} className="rounded border border-border bg-surface-2 px-3 py-2">
                      {ob}
                    </li>
                  ))
                ) : (
                  <li className="text-ink-3">No se detectaron verbos obligacionales en el texto.</li>
                )}
              </ul>
            </article>
          </section>
        </div>
      )}

      {tab === "comparar" && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-[12px] border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Versión A (Base)</h2>
                <label className="cursor-pointer rounded border border-border bg-surface px-2 py-1 text-[12px] text-ink hover:bg-surface-2">
                  Cargar archivo
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f, "A");
                    }}
                  />
                </label>
              </div>
              <textarea
                aria-label="Texto de la versión A"
                rows={8}
                value={textA}
                onChange={(e) => setTextA(e.target.value)}
                className="mt-2 w-full rounded-md border border-border bg-surface p-2.5 text-xs leading-5 text-ink"
              />
            </section>

            <section className="rounded-[12px] border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-medium">Versión B (Propuesta)</h2>
                <label className="cursor-pointer rounded border border-border bg-surface px-2 py-1 text-[12px] text-ink hover:bg-surface-2">
                  Cargar archivo
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f, "B");
                    }}
                  />
                </label>
              </div>
              <textarea
                aria-label="Texto de la versión B"
                rows={8}
                value={textB}
                onChange={(e) => setTextB(e.target.value)}
                className="mt-2 w-full rounded-md border border-border bg-surface p-2.5 text-xs leading-5 text-ink"
              />
            </section>
          </div>

          <section className="rounded-[12px] border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-sm font-medium">Resultado de comparación cláusula por cláusula</h2>
              <div className="flex flex-wrap gap-2 text-xs tabular-nums">
                <span className="rounded bg-surface-2 px-2 py-0.5 text-ink">
                  Similitud: {comparison.similarityPct}%
                </span>
                <span className="rounded bg-redline-ins-soft px-2 py-0.5 text-redline-ins">
                  +{comparison.addedCount} añadidas
                </span>
                <span className="rounded bg-redline-del-soft px-2 py-0.5 text-redline-del">
                  -{comparison.removedCount} eliminadas
                </span>
              </div>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs leading-5">
              {comparison.lines.map((line, idx) => (
                <li
                  key={idx}
                  className={`rounded px-3 py-1.5 ${
                    line.type === "added"
                      ? "border-l-2 border-redline-ins-solid bg-redline-ins-soft text-redline-ins"
                      : line.type === "removed"
                        ? "border-l-2 border-redline-del-solid bg-redline-del-soft text-redline-del line-through"
                        : "bg-surface-2/60 text-ink-2"
                  }`}
                >
                  <span className="mr-2 font-mono font-semibold">
                    {line.type === "added" ? "+" : line.type === "removed" ? "-" : "·"}
                  </span>
                  {line.text}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === "solicitar" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <form onSubmit={submitDocRequest} className="rounded-[12px] border border-border bg-card p-4 space-y-3">
            <h2 className="text-sm font-medium">Solicitar documento no hallado en base de datos</h2>
            <p className="text-xs text-ink-2">
              Replica el servicio de localización documental: indica la casación, sentencia o norma que necesitas. En modo demo, la solicitud se registra localmente en tu sesión.
            </p>

            <label className="block text-xs text-ink-2">
              Tipo de documento
              <select
                value={reqKind}
                onChange={(e) => setReqKind(e.target.value as DocRequestItem["docKind"])}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
              >
                <option value="Jurisprudencia">Jurisprudencia</option>
                <option value="Legislación">Legislación</option>
                <option value="Resolución administrativa">Resolución administrativa</option>
                <option value="Doctrina">Doctrina</option>
              </select>
            </label>

            <label className="block text-xs text-ink-2">
              Número de expediente, casación o norma *
              <input
                required
                value={reqRef}
                onChange={(e) => setReqRef(e.target.value)}
                placeholder="Ej.: Casación N.° 4521-2024-LIMA"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
              />
            </label>

            <label className="block text-xs text-ink-2">
              Órgano o entidad
              <input
                value={reqOrgan}
                onChange={(e) => setReqOrgan(e.target.value)}
                placeholder="Ej.: Sala Civil Permanente / INDECOPI / Tribunal Fiscal"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
              />
            </label>

            <label className="block text-xs text-ink-2">
              Datos adicionales
              <textarea
                rows={3}
                value={reqNotes}
                onChange={(e) => setReqNotes(e.target.value)}
                placeholder="Tema, partes o año aproximado…"
                className="mt-1 w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
              />
            </label>

            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-fg hover:opacity-95"
            >
              Registrar solicitud documental
            </button>

            {reqSent && (
              <p role="status" className="inline-flex items-center gap-1.5 text-xs text-risk-low">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Solicitud registrada en la cola de demostración.
              </p>
            )}
          </form>

          <section className="rounded-[12px] border border-border bg-card p-4">
            <h2 className="text-sm font-medium">Solicitudes recientes ({requests.length})</h2>
            <ul className="mt-3 space-y-3">
              {requests.map((item) => (
                <li key={item.id} className="rounded-md border border-border bg-surface p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded bg-tinta-subtle px-2 py-0.5 text-tinta">{item.docKind}</span>
                    <span
                      className={
                        item.status.startsWith("Localizado")
                          ? "badge-risk badge-risk-low"
                          : "badge-risk badge-risk-medium"
                      }
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{item.reference}</p>
                  <p className="text-xs text-ink-2">{item.organ} · Solicitado: {item.requestedAt}</p>
                  <p className="mt-1 text-xs text-ink-2">{item.notes}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Page>
  );
}

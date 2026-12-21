"use client";

import { useState } from "react";
import { citationsFromIds } from "@/lib/citations";
import { sampleContracts } from "@/lib/data/sample-contracts";
import { applyFinding, reviewContract, severityLabel } from "@/lib/review/engine";
import { cn } from "@/lib/cn";
import { RegisterTimeLink } from "@/components/ui/RegisterTimeLink";
import { playbookConflicts } from "@/lib/modules/playbook";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";
import type { Finding } from "@/lib/types";

function Diff({ original, proposed }: { original: string; proposed: string }) {
  return (
    <div className="mt-2 grid gap-2 text-xs">
      <p className="rounded-md bg-alto-soft px-2 py-1.5 text-alto line-through">{original}</p>
      <p className="rounded-md bg-bajo-soft px-2 py-1.5 text-bajo">{proposed}</p>
    </div>
  );
}

export function RevisorView() {
  const { setSource } = useWorkspace();
  const { rules } = useOps();
  const [text, setText] = useState(sampleContracts[0].text);
  const [findings, setFindings] = useState<Finding[]>(() => reviewContract(sampleContracts[0].text));
  const [activeId, setActiveId] = useState<string | null>(findings[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const conflicts = playbookConflicts(text, rules);

  const active = findings.find((item) => item.id === activeId) ?? null;
  const openCount = findings.filter((item) => item.status === "abierto").length;

  async function analyze(nextText = text) {
    const response = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: nextText }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "No se pudo revisar el contrato");
      return;
    }
    setFindings(data.findings);
    setActiveId(data.findings[0]?.id ?? null);
    setError(null);
  }

  async function onUpload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/extract", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "No se pudo leer el archivo");
      return;
    }
    setText(data.text);
    await analyze(data.text);
  }

  function apply(finding: Finding) {
    const next = applyFinding(text, finding);
    setText(next);
    setFindings((current) =>
      current.map((item) => (item.id === finding.id ? { ...item, status: "aplicado" } : item)),
    );
  }

  function discard(finding: Finding) {
    setFindings((current) =>
      current.map((item) => (item.id === finding.id ? { ...item, status: "descartado" } : item)),
    );
  }

  async function downloadDocx() {
    const response = await fetch("/api/export-docx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Contrato revisado", text }),
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "contrato-revisado.docx";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <h1 className="mr-auto font-serif text-2xl">Revisor y redline</h1>
        {sampleContracts.map((contract) => (
          <button
            key={contract.id}
            type="button"
            className="rounded-md border border-line px-2.5 py-1.5 text-xs hover:bg-surface-2"
            onClick={() => {
              setText(contract.text);
              const next = reviewContract(contract.text);
              setFindings(next);
              setActiveId(next[0]?.id ?? null);
            }}
          >
            {contract.name}
          </button>
        ))}
        <label className="rounded-md border border-line px-2.5 py-1.5 text-xs hover:bg-surface-2">
          Subir archivo
          <input
            type="file"
            className="hidden"
            accept=".txt,.md,.pdf,.docx"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onUpload(file);
            }}
          />
        </label>
        <button
          type="button"
          className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
          onClick={() => void analyze()}
        >
          Revisar
        </button>
        <button type="button" className="rounded-md border border-line px-3 py-1.5 text-xs" onClick={() => void downloadDocx()}>
          Exportar .docx
        </button>
        <RegisterTimeLink
          task="Revisión de contrato"
          narrative="Revisión y redline del contrato del asunto activo, con contraste frente al playbook del estudio."
          minutes={60}
        />
      </div>
      {conflicts.length > 0 && (
        <div className="border-b border-border bg-risk-medium-soft px-4 py-2 text-xs text-risk-medium">
          Playbook: {conflicts.map((item) => item.title).join(" · ")}
        </div>
      )}
      {error && <p className="px-4 py-2 text-sm text-alto">{error}</p>}
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
        <section className="flex min-h-[46vh] flex-col border-b border-line lg:min-h-0 lg:border-b-0 lg:border-r">
          <div className="border-b border-line px-4 py-2 text-xs text-ink-2">
            Documento · {openCount} hallazgos abiertos
            {active ? ` · pasaje: ${active.location}` : ""}
          </div>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="min-h-[240px] flex-1 resize-none bg-surface px-4 py-4 font-serif text-sm leading-7"
            aria-label="Texto del contrato"
          />
        </section>
        <section className="min-h-[46vh] overflow-y-auto p-4 lg:min-h-0">
          <h2 className="text-sm font-medium">Hallazgos</h2>
          <ul className="mt-3 space-y-3">
            {findings.map((finding) => (
              <li key={finding.id}>
                <article
                  className={cn(
                    "rounded-lg border p-3",
                    finding.id === activeId ? "border-primary" : "border-line",
                    finding.status !== "abierto" && "opacity-70",
                  )}
                >
                  <button type="button" className="w-full text-left" onClick={() => setActiveId(finding.id)}>
                    <span
                      className={cn(
                        "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold",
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
                        className="rounded bg-tinta-subtle px-1.5 py-0.5 text-[11px] text-tinta"
                        onClick={() => setSource(citation)}
                      >
                        [{index + 1}] {citation.locator}
                      </button>
                    ))}
                  </div>
                  {finding.status === "abierto" && (
                    <>
                      <Diff original={finding.original} proposed={finding.proposed} />
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          className="rounded-md bg-primary px-3 py-1.5 text-xs text-primary-fg"
                          onClick={() => apply(finding)}
                        >
                          Aplicar corrección
                        </button>
                        <button
                          type="button"
                          className="rounded-md border border-line px-3 py-1.5 text-xs"
                          onClick={() => discard(finding)}
                        >
                          Descartar
                        </button>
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

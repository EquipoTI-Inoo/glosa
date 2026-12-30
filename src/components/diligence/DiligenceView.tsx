"use client";

import { CaseContextSelect } from "@/components/cases/CaseContextSelect";
import { useMemo, useState } from "react";
import { diligenceDocs } from "@/lib/data/diligence";
import { diligenceCsv, reviewDiligenceDoc } from "@/lib/modules/diligence";
import { downloadText } from "@/lib/modules/timesheet";
import type { DiligenceDoc, DiligenceField } from "@/lib/modules/types";
import { useWorkspace } from "@/lib/store/workspace";

const columns: { id: DiligenceField; label: string }[] = [
  { id: "parte", label: "Parte contraria" },
  { id: "vigencia", label: "Vigencia" },
  { id: "monto", label: "Monto/Moneda" },
  { id: "penalidad", label: "Penalidad" },
  { id: "arbitraje", label: "Cláusula arbitral" },
  { id: "datos", label: "Ley 29733" },
  { id: "riesgo", label: "Nivel de riesgo" },
];

export function DiligenceView() {
  const { activeMatter } = useWorkspace();
  const matterDocs = diligenceDocs.filter((doc) => doc.matterId === activeMatter.id);
  const [selected, setSelected] = useState<string[]>(matterDocs.map((doc) => doc.id));
  const [matterKey, setMatterKey] = useState(activeMatter.id);
  if (matterKey !== activeMatter.id) {
    setMatterKey(activeMatter.id);
    setSelected(diligenceDocs.filter((doc) => doc.matterId === activeMatter.id).map((doc) => doc.id));
  }
  const [extra, setExtra] = useState<DiligenceDoc[]>([]);
  const [risk, setRisk] = useState<"todos" | "alto" | "medio" | "bajo">("todos");
  const [excerpt, setExcerpt] = useState<string | null>(null);

  const docs = [...diligenceDocs, ...extra].filter((doc) => selected.includes(doc.id) || extra.some((item) => item.id === doc.id));
  const rows = useMemo(() => docs.map(reviewDiligenceDoc).filter((row) => risk === "todos" || row.risk === risk), [docs, risk]);

  async function onUpload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/extract", { method: "POST", body: form, credentials: "include" });
    const data = await response.json();
    if (!response.ok) return;
    const doc = { id: `up-${Date.now()}`, matterId: activeMatter.id, name: file.name, text: data.text as string };
    setExtra((current) => [...current, doc]);
    setSelected((current) => [...current, doc.id]);
  }

  return (
    <div className="min-w-0 px-4 py-5 lg:px-8 lg:py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-[26px] leading-tight sm:text-[28px]">Due diligence</h1>
          <p className="mt-1 text-sm text-ink-2">Compara contratos del caso; cada celda abre su extracto.</p>
          <CaseContextSelect className="mt-2" />
        </div>
        <button
          type="button"
          className="rounded-md border border-border px-3 py-2 text-sm"
          onClick={() => downloadText("matriz-due-diligence.csv", diligenceCsv(rows))}
        >
          Exportar CSV
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {diligenceDocs
          .filter((doc) => doc.matterId === activeMatter.id)
          .map((doc) => (
            <label key={doc.id} className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs">
              <input
                type="checkbox"
                checked={selected.includes(doc.id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked ? [...current, doc.id] : current.filter((id) => id !== doc.id),
                  )
                }
              />
              {doc.name}
            </label>
          ))}
        <label className="rounded-md border border-border px-2.5 py-1.5 text-xs">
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
        <select value={risk} onChange={(event) => setRisk(event.target.value as typeof risk)} className="rounded-md border border-border bg-card px-2 py-1.5 text-xs">
          <option value="todos">Todo riesgo</option>
          <option value="alto">Alto</option>
          <option value="medio">Medio</option>
          <option value="bajo">Bajo</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-[12px] border border-border bg-card">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border text-xs text-ink-2">
            <tr>
              <th className="px-3 py-2 font-medium">Documento</th>
              {columns.map((column) => (
                <th key={column.id} className="px-3 py-2 font-medium">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="px-3 py-3 font-medium">{row.name}</td>
                {columns.map((column) => (
                  <td key={column.id} className="px-3 py-3">
                    <button type="button" className="max-w-[180px] text-left text-tinta underline-offset-2 hover:underline" onClick={() => setExcerpt(row.cells[column.id].excerpt)}>
                      {row.cells[column.id].value}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {excerpt && (
        <aside className="mt-4 rounded-[12px] border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Extracto</h2>
            <button type="button" className="text-xs text-ink-2" onClick={() => setExcerpt(null)}>
              Cerrar
            </button>
          </div>
          <p className="doc-prose mt-2 text-[15px]">{excerpt}</p>
        </aside>
      )}
    </div>
  );
}

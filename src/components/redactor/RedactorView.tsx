"use client";

import { useMemo, useState } from "react";
import { templates } from "@/lib/data/templates";
import {
  defaultClauses,
  defaultValues,
  missingRequired,
  renderContract,
} from "@/lib/contracts/render";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { WordEditor } from "@/components/editor/WordEditor";
import { cn } from "@/lib/cn";

export function RedactorView() {
  const [templateId, setTemplateId] = useState(templates[0].id);
  const template = templates.find((item) => item.id === templateId) ?? templates[0];
  const [values, setValues] = useState(() => defaultValues(template));
  const [clauses, setClauses] = useState(() => defaultClauses(template));
  const [step, setStep] = useState(0);
  const [editorKey, setEditorKey] = useState(0);

  const preview = useMemo(
    () => renderContract(template, values, clauses),
    [template, values, clauses],
  );
  const [draft, setDraft] = useState(preview);
  const missing = missingRequired(template, values);
  const groups = [...new Set(template.variables.map((variable) => variable.group))];

  function selectTemplate(id: string) {
    const next = templates.find((item) => item.id === id) ?? templates[0];
    setTemplateId(next.id);
    setValues(defaultValues(next));
    setClauses(defaultClauses(next));
    setStep(0);
    setDraft(renderContract(next, defaultValues(next), defaultClauses(next)));
    setEditorKey((value) => value + 1);
  }

  function downloadMarkdown() {
    const blob = new Blob([draft], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${template.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <section className="w-full border-b border-line p-4 lg:min-h-0 lg:w-[42%] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
          Redactor
        </p>
        <h1 className="mt-1 font-serif text-3xl">Contratos repetitivos</h1>
        <p className="mt-2 text-sm text-ink-2">{template.legalBasis}</p>

        <div className="mt-4 grid gap-2">
          {templates.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTemplate(item.id)}
              className={cn(
                "rounded-[12px] border px-3 py-2 text-left",
                item.id === template.id ? "border-primary bg-tinta-subtle" : "border-line bg-surface",
              )}
            >
              <span className="block text-sm font-medium">{item.name}</span>
              <span className="block text-xs text-ink-2">{item.summary}</span>
            </button>
          ))}
        </div>

        <ol className="mt-5 flex gap-2 text-xs">
          {["Plantilla", "Variables", "Cláusulas"].map((label, index) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setStep(index)}
                className={cn(
                  "rounded-[12px] px-3 py-1",
                  step === index ? "bg-primary text-primary-fg" : "bg-surface-2",
                )}
              >
                {index + 1}. {label}
              </button>
            </li>
          ))}
        </ol>

        {step === 1 || step === 0 ? (
          <div className="mt-4 space-y-5">
            {groups.map((group) => (
              <fieldset key={group} className="space-y-3">
                <legend className="text-sm font-medium">{group}</legend>
                {template.variables
                  .filter((variable) => variable.group === group)
                  .map((variable) => (
                    <label key={variable.id} className="block text-sm">
                      <span className="mb-1 block text-ink-2">{variable.label}</span>
                      {variable.type === "textarea" ? (
                        <textarea
                          value={values[variable.id] ?? ""}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [variable.id]: event.target.value,
                            }))
                          }
                          className="min-h-20 w-full rounded-md border border-line bg-surface px-3 py-2"
                        />
                      ) : variable.type === "select" ? (
                        <select
                          value={values[variable.id] ?? ""}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [variable.id]: event.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-line bg-surface px-3 py-2"
                        >
                          {variable.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={variable.type === "date" ? "date" : variable.type === "number" || variable.type === "currency" ? "number" : "text"}
                          value={values[variable.id] ?? ""}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [variable.id]: event.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-line bg-surface px-3 py-2"
                        />
                      )}
                    </label>
                  ))}
              </fieldset>
            ))}
          </div>
        ) : null}

        {step === 2 && (
          <div className="mt-4 space-y-3">
            {template.clauses.map((clause) => {
              const checked = clauses.includes(clause.id);
              return (
                <label key={clause.id} className="block rounded-[12px] border border-line bg-surface p-3">
                  <span className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setClauses((current) =>
                          checked
                            ? current.filter((id) => id !== clause.id)
                            : [...current, clause.id],
                        )
                      }
                    />
                    <span>
                      <span className="block text-sm font-medium">{clause.title}</span>
                      <span className="block text-xs text-ink-2">
                        {clause.variant} · {clause.note}
                      </span>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex min-h-[70vh] min-w-0 flex-1 flex-col lg:min-h-0">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <p className="text-sm text-ink-2">
            {missing.length ? `Faltan: ${missing.join(", ")}` : "Documento editable"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-md border border-line px-3 py-1.5 text-sm"
              onClick={() => {
                localStorage.removeItem(`glosa.doc.redactor-${template.id}`);
                setDraft(preview);
                setEditorKey((value) => value + 1);
              }}
            >
              Regenerar desde la plantilla
            </button>
            <button type="button" className="rounded-md border border-line px-3 py-1.5 text-sm" onClick={downloadMarkdown}>
              Descargar .md
            </button>
            <SaveToCase kind="escrito" title={template.name} body={draft} href="/redactor" />
          </div>
        </div>
        <div className="min-h-0 flex-1">
          <WordEditor
            key={`${template.id}-${editorKey}`}
            docId={`redactor-${template.id}`}
            title={template.name}
            initialText={draft}
            onChange={({ text }) => setDraft(text)}
          />
        </div>
      </section>
    </div>
  );
}

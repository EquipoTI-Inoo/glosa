"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { templates } from "@/lib/data/templates";
import {
  defaultClauses,
  defaultValues,
  renderContract,
} from "@/lib/contracts/render";
import { errorLabels, unsafeDraftReasons, validateTemplate } from "@/lib/contracts/validate";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { WordEditor } from "@/components/editor/WordEditor";
import { cn } from "@/lib/cn";

const STEPS = ["Plantilla", "Variables", "Cláusulas"];

export function RedactorView() {
  const [templateId, setTemplateId] = useState(templates[0].id);
  const template = templates.find((item) => item.id === templateId) ?? templates[0];
  const [values, setValues] = useState(() => defaultValues(template));
  const [clauses, setClauses] = useState(() => defaultClauses(template));
  const [step, setStep] = useState(0);
  const [editorKey, setEditorKey] = useState(0);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const preview = useMemo(
    () => renderContract(template, values, clauses),
    [template, values, clauses],
  );
  const [draft, setDraft] = useState(preview);
  const errors = useMemo(() => validateTemplate(template, values), [template, values]);
  const errorCount = Object.keys(errors).length;
  const draftIssues = useMemo(() => unsafeDraftReasons(draft), [draft]);
  const blocked = errorCount > 0 || draftIssues.length > 0;
  const groups = [...new Set(template.variables.map((variable) => variable.group))];

  const dirty = useMemo(() => {
    const defaults = defaultValues(template);
    const defaultClauseIds = defaultClauses(template);
    const valuesChanged = template.variables.some((variable) => (values[variable.id] ?? "") !== (defaults[variable.id] ?? ""));
    const clausesChanged =
      clauses.length !== defaultClauseIds.length || clauses.some((id) => !defaultClauseIds.includes(id));
    return valuesChanged || clausesChanged || edited;
  }, [template, values, clauses, edited]);

  useEffect(() => {
    if (!pendingTemplate) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingTemplate(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingTemplate]);

  function applyTemplate(id: string) {
    const next = templates.find((item) => item.id === id) ?? templates[0];
    localStorage.removeItem("glosa.doc.redactor-" + next.id);
    setTemplateId(next.id);
    setValues(defaultValues(next));
    setClauses(defaultClauses(next));
    setStep(0);
    setDraft(renderContract(next, defaultValues(next), defaultClauses(next)));
    setEditorKey((value) => value + 1);
    setTouched({});
    setSubmitted(false);
    setEdited(false);
    setPendingTemplate(null);
  }

  function selectTemplate(id: string) {
    if (id === template.id) {
      setStep(1);
      return;
    }
    if (dirty) {
      setPendingTemplate(id);
      return;
    }
    applyTemplate(id);
  }

  function updateValue(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
  }

  function regenerate() {
    setSubmitted(true);
    if (errorCount) {
      setStep(1);
      return;
    }
    localStorage.removeItem("glosa.doc.redactor-" + template.id);
    setDraft(preview);
    setEdited(false);
    setEditorKey((value) => value + 1);
  }

  function downloadMarkdown() {
    setSubmitted(true);
    if (blocked) return;
    const blob = new Blob([draft], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = template.id + ".md";
    link.click();
    URL.revokeObjectURL(url);
  }

  const pendingName = templates.find((item) => item.id === pendingTemplate)?.name ?? "";

  return (
    <div className="flex min-w-0 flex-col lg:h-full lg:flex-row lg:overflow-hidden">
      <section className="w-full border-b border-line px-4 py-5 lg:min-h-0 lg:w-[42%] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-8 lg:py-6">
        <h1 className="font-serif text-[26px] leading-tight sm:text-[28px]">Redactor</h1>
        <p className="mt-1 text-sm text-ink-2">Contratos repetitivos · {template.legalBasis}</p>

        <ol className="mt-5 flex flex-wrap gap-2 text-xs" aria-label="Pasos del redactor">
          {STEPS.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setStep(index)}
                aria-current={step === index ? "step" : undefined}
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

        {step === 0 && (
          <div className="mt-4 grid gap-2" role="group" aria-label="Plantillas disponibles">
            {templates.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTemplate(item.id)}
                aria-pressed={item.id === template.id}
                className={cn(
                  "rounded-[12px] border px-3 py-2 text-left",
                  item.id === template.id ? "border-primary bg-tinta-subtle" : "border-line bg-surface",
                )}
              >
                <span className="block text-sm font-medium">{item.name}</span>
                <span className="block text-xs text-ink-2">{item.summary}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStep(1)}
              className="mt-2 justify-self-start rounded-md bg-primary px-3 py-1.5 text-sm text-primary-fg"
            >
              Continuar con «{template.name}»
            </button>
          </div>
        )}

        {step === 1 && (
          <form
            className="mt-4 space-y-5"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              regenerate();
            }}
          >
            <p className="text-xs text-ink-2">
              Plantilla: <span className="font-medium text-ink">{template.name}</span>. Los campos marcados con * son obligatorios.
            </p>
            {submitted && errorCount > 0 && (
              <div role="alert" className="rounded-[12px] border border-alto/40 bg-alto-soft px-3 py-2 text-sm text-alto">
                Revisa {errorCount} {errorCount === 1 ? "campo" : "campos"} antes de generar: {errorLabels(template, errors).join(", ")}.
              </div>
            )}
            {groups.map((group) => (
              <fieldset key={group} className="space-y-3">
                <legend className="text-sm font-medium">{group}</legend>
                {template.variables
                  .filter((variable) => variable.group === group)
                  .map((variable) => {
                    const showError = Boolean(errors[variable.id]) && (submitted || touched[variable.id]);
                    const errorId = "redactor-error-" + variable.id;
                    const inputId = "redactor-" + variable.id;
                    const common = {
                      id: inputId,
                      value: values[variable.id] ?? "",
                      "aria-invalid": showError || undefined,
                      "aria-describedby": showError ? errorId : undefined,
                      "aria-required": variable.required || undefined,
                      onBlur: () => setTouched((current) => ({ ...current, [variable.id]: true })),
                      className: cn(
                        "w-full rounded-md border bg-surface px-3 py-2",
                        showError ? "border-alto" : "border-line",
                        variable.type === "textarea" && "min-h-20",
                      ),
                    };
                    return (
                      <div key={variable.id} className="text-sm">
                        <label htmlFor={inputId} className="mb-1 block text-ink-2">
                          {variable.label}
                          {variable.required ? <span aria-hidden="true"> *</span> : null}
                        </label>
                        {variable.type === "textarea" ? (
                          <textarea {...common} onChange={(event) => updateValue(variable.id, event.target.value)} />
                        ) : variable.type === "select" ? (
                          <select {...common} onChange={(event) => updateValue(variable.id, event.target.value)}>
                            {variable.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            {...common}
                            type={variable.type === "date" ? "date" : "text"}
                            inputMode={variable.type === "number" || variable.type === "currency" ? "decimal" : undefined}
                            onChange={(event) => updateValue(variable.id, event.target.value)}
                          />
                        )}
                        {showError && (
                          <p id={errorId} className="mt-1 text-xs text-alto">
                            {errors[variable.id]}
                          </p>
                        )}
                      </div>
                    );
                  })}
              </fieldset>
            ))}
            <button type="submit" className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-fg">
              Generar documento
            </button>
          </form>
        )}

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
          <p className="text-sm text-ink-2" role="status">
            {errorCount
              ? "Faltan o son inválidos " + errorCount + " " + (errorCount === 1 ? "dato" : "datos") + ": " + errorLabels(template, errors).join(", ")
              : draftIssues.length
                ? "El documento no puede exportarse: " + draftIssues.join("; ") + "."
                : "Documento editable"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-md border border-line px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              onClick={regenerate}
              disabled={errorCount > 0}
            >
              Regenerar desde la plantilla
            </button>
            <button
              type="button"
              className="rounded-md border border-line px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              onClick={downloadMarkdown}
              disabled={blocked}
              title={blocked ? "Corrige los datos antes de exportar" : undefined}
            >
              Descargar .md
            </button>
            <SaveToCase kind="escrito" title={template.name} body={draft} href="/redactor" disabled={blocked} />
          </div>
        </div>
        <div className="min-h-0 flex-1">
          <WordEditor
            key={template.id + "-" + editorKey}
            docId={"redactor-" + template.id}
            title={template.name}
            initialText={draft}
            allowExpand
            onChange={({ text }) => {
              setDraft(text);
              setEdited(true);
            }}
          />
        </div>
      </section>

      {pendingTemplate && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 px-4" onClick={() => setPendingTemplate(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="redactor-cambio-titulo"
            aria-describedby="redactor-cambio-desc"
            className="w-full max-w-md rounded-[16px] border border-border bg-background p-5 text-ink shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="redactor-cambio-titulo" className="font-serif text-xl">¿Cambiar de plantilla?</h2>
            <p id="redactor-cambio-desc" className="mt-2 text-sm leading-6 text-ink-2">
              Tienes cambios en «{template.name}». Si cambias a «{pendingName}», se reemplazarán los datos del formulario y el documento actual.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                className="rounded-md border border-border px-3 py-2 text-sm"
                onClick={() => setPendingTemplate(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg"
                onClick={() => applyTemplate(pendingTemplate)}
              >
                Cambiar y descartar cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { matters } from "@/lib/data/matters";
import { countdown, deadlineStatus, extractDeadlines, statusLabel } from "@/lib/modules/deadlines";
import type { Deadline, DeadlineKind, DeadlineStatus } from "@/lib/modules/types";
import { useOps } from "@/lib/store/ops";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { formatLongDate } from "@/lib/dates";
import { limaToday } from "@/lib/time";
import { compactErrors, dateError, hasErrors, requiredText, type FieldErrors } from "@/lib/forms/validate";

export function DeadlinesView() {
  const { activeMatter } = useWorkspace();
  // Cuenta regresiva contra la fecha real de hoy en America/Lima.
  const [TODAY] = useState(() => limaToday());
  const { deadlines, setDeadlines } = useOps();
  const [status, setStatus] = useState<"todos" | DeadlineStatus>("todos");
  const [kind, setKind] = useState<"todos" | DeadlineKind>("todos");
  const [materia, setMateria] = useState("todas");
  const [matterId, setMatterId] = useState("todos");
  const [paste, setPaste] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(TODAY);
  const [formErrors, setFormErrors] = useState<FieldErrors<"title" | "dueDate">>({});

  const materias = [...new Set(deadlines.map((item) => item.materia))];

  const rows = useMemo(() => {
    return deadlines.filter((item) => {
      const current = deadlineStatus(item, TODAY);
      if (status !== "todos" && current !== status) return false;
      if (kind !== "todos" && item.kind !== kind) return false;
      if (materia !== "todas" && item.materia !== materia) return false;
      if (matterId !== "todos" && item.matterId !== matterId) return false;
      return true;
    });
  }, [deadlines, status, kind, materia, matterId, TODAY]);

  function addDeadline(partial: Partial<Deadline> & Pick<Deadline, "title" | "dueDate">) {
    setDeadlines([
      {
        id: `plz-${Date.now()}`,
        matterId: activeMatter.id,
        kind: "procesal",
        materia: activeMatter.area,
        source: "Alta manual",
        done: false,
        ...partial,
      },
      ...deadlines,
    ]);
  }

  return (
    <Page>
      <PageHeader
        title="Radar de plazos"
        description={`Vencimientos procesales y contractuales. Cuenta regresiva al ${formatLongDate(TODAY)}.`}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <select aria-label="Estado" value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="max-w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
          <option value="todos">Todos los estados</option>
          <option value="critico">Crítico</option>
          <option value="proximo">Próximo</option>
          <option value="vigente">Vigente</option>
          <option value="cumplido">Cumplido</option>
        </select>
        <select aria-label="Tipo de plazo" value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="max-w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
          <option value="todos">Procesal y contractual</option>
          <option value="procesal">Procesal</option>
          <option value="contractual">Contractual</option>
        </select>
        <select aria-label="Materia" value={materia} onChange={(event) => setMateria(event.target.value)} className="max-w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
          <option value="todas">Todas las materias</option>
          {materias.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select aria-label="Expediente" value={matterId} onChange={(event) => setMatterId(event.target.value)} className="max-w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
          <option value="todos">Todos los expedientes</option>
          {matters.map((matter) => (
            <option key={matter.id} value={matter.id}>
              {casePrimaryLabel(matter)} · {matter.representedParty}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 hidden overflow-x-auto rounded-[12px] border border-border bg-card md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-border text-xs text-ink-2">
            <tr>
              <th className="px-3 py-2 font-medium">Plazo</th>
              <th className="px-3 py-2 font-medium">Expediente</th>
              <th className="px-3 py-2 font-medium">Tipo</th>
              <th className="px-3 py-2 font-medium">Vence</th>
              <th className="px-3 py-2 font-medium">Cuenta</th>
              <th className="px-3 py-2 font-medium">Estado</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const current = deadlineStatus(item, TODAY);
              const left = countdown(item, TODAY);
              const matter = matters.find((entry) => entry.id === item.matterId);
              return (
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3">
                    <p>{item.title}</p>
                    <p className="cite mt-1 text-tinta">{item.source}</p>
                  </td>
                  <td className="px-3 py-3 text-sm">{matter ? `${casePrimaryLabel(matter)} · ${matter.representedParty}` : ""}</td>
                  <td className="px-3 py-3 capitalize">{item.kind}</td>
                  <td className="px-3 py-3 tabular-nums">{item.dueDate}</td>
                  <td className="px-3 py-3 text-xs tabular-nums text-ink-2">
                    {item.done
                      ? "Cumplido"
                      : `${left.calendar} d. calendario · ${left.business} d. hábiles`}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={
                        current === "critico"
                          ? "badge-risk badge-risk-high"
                          : current === "proximo"
                            ? "badge-risk badge-risk-medium"
                            : "badge-risk badge-risk-low"
                      }
                    >
                      {statusLabel[current]}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    {!item.done && (
                      <button
                        type="button"
                        className="text-xs text-primary-text"
                        onClick={() =>
                          setDeadlines(deadlines.map((entry) => (entry.id === item.id ? { ...entry, done: true } : entry)))
                        }
                      >
                        Marcar cumplido
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 space-y-3 md:hidden">
        {rows.length === 0 && <li className="rounded-[12px] border border-border bg-card p-4 text-sm text-ink-2">No hay plazos con estos filtros.</li>}
        {rows.map((item) => {
          const current = deadlineStatus(item, TODAY);
          const left = countdown(item, TODAY);
          const matter = matters.find((entry) => entry.id === item.matterId);
          return (
            <li key={item.id} className="min-w-0 rounded-[12px] border border-border bg-card p-4">
              <p className="break-words text-sm font-medium">{item.title}</p>
              <p className="cite mt-1 break-words text-tinta">{item.source}</p>
              <p className="mt-2 break-words text-xs text-ink-2">{matter ? casePrimaryLabel(matter) + " · " + matter.representedParty : "Sin expediente"}</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><dt className="text-ink-3">Tipo</dt><dd className="capitalize">{item.kind}</dd></div>
                <div><dt className="text-ink-3">Vence</dt><dd className="whitespace-nowrap tabular-nums">{item.dueDate}</dd></div>
                <div className="col-span-2"><dt className="text-ink-3">Cuenta</dt><dd>{item.done ? "Cumplido" : left.calendar + " d. calendario · " + left.business + " d. hábiles"}</dd></div>
                <div><dt className="text-ink-3">Estado</dt><dd className="mt-1"><span className={current === "critico" ? "badge-risk badge-risk-high" : current === "proximo" ? "badge-risk badge-risk-medium" : "badge-risk badge-risk-low"}>{statusLabel[current]}</span></dd></div>
              </dl>
              {!item.done && (
                <button
                  type="button"
                  className="mt-3 text-sm text-primary-text"
                  onClick={() => setDeadlines(deadlines.map((entry) => (entry.id === item.id ? { ...entry, done: true } : entry)))}
                >
                  Marcar cumplido
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <form
          noValidate
          className="rounded-[12px] border border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const next = compactErrors<"title" | "dueDate">({
              title: requiredText(title, "Describe el plazo."),
              dueDate: dateError(dueDate),
            });
            setFormErrors(next);
            if (hasErrors(next)) return;
            addDeadline({ title: title.trim(), dueDate });
            setTitle("");
          }}
        >
          <h2 className="text-sm font-medium">Agregar plazo</h2>
          <label className="mt-3 block text-sm">Descripción *
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Descripción" aria-invalid={Boolean(formErrors.title) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm" />
            {formErrors.title && <span className="mt-1 block text-xs text-alto">{formErrors.title}</span>}
          </label>
          <label className="mt-2 block text-sm">Fecha de vencimiento *
            <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-invalid={Boolean(formErrors.dueDate) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm" />
            {formErrors.dueDate && <span className="mt-1 block text-xs text-alto">{formErrors.dueDate}</span>}
          </label>
          <button type="submit" className="mt-3 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
            Guardar plazo
          </button>
        </form>
        <div className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Extraer plazos de un texto</h2>
          <textarea value={paste} onChange={(event) => setPaste(event.target.value)} className="mt-3 min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm" placeholder="Pega una resolución o un correo con fechas." />
          <button
            type="button"
            className="mt-3 rounded-md border border-border px-3 py-2 text-sm"
            onClick={() => {
              const found = extractDeadlines(paste, activeMatter.id);
              if (found.length) setDeadlines([...found, ...deadlines]);
              setPaste("");
            }}
          >
            Extraer y agregar
          </button>
        </div>
      </div>
    </Page>
  );
}

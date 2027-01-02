"use client";

import { CircleCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { countdown, countdownLabel, deadlineStatus, extractDeadlines, statusLabel } from "@/lib/modules/deadlines";
import type { DeadlineKind, DeadlineStatus } from "@/lib/modules/types";
import { opsSync, syncDeadlinesFromServer, useOps } from "@/lib/store/ops";
import { LoadError } from "@/components/ui/LoadState";
import { StatusText } from "@/components/ui/StatusText";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { formatLongDate } from "@/lib/dates";
import { dayMonthYear } from "@/lib/modules/calendar";
import { limaToday } from "@/lib/time";
import { compactErrors, dateError, hasErrors, requiredText, type FieldErrors } from "@/lib/forms/validate";

export function DeadlinesView() {
  const { cases: matters, activeMatter } = useWorkspace();
  // Cuenta regresiva contra la fecha real de hoy en America/Lima.
  const [TODAY] = useState(() => limaToday());
  const { deadlines, createDeadline, toggleDeadline, removeDeadline } = useOps();
  const syncStatus = opsSync.useStatus();
  // Sin plazos aún confirmados por el servidor: no se muestra «No hay plazos».
  const pendingSync = !deadlines.length && syncStatus !== "ready";
  const retrySync = () => {
    opsSync.set("loading");
    void syncDeadlinesFromServer();
  };
  const [status, setStatus] = useState<"todos" | DeadlineStatus>("todos");
  const [kind, setKind] = useState<"todos" | DeadlineKind>("todos");
  const [materia, setMateria] = useState("todas");
  const [matterId, setMatterId] = useState("todos");
  const [paste, setPaste] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(TODAY);
  const [newCaseId, setNewCaseId] = useState("");
  const [newKind, setNewKind] = useState<DeadlineKind>("procesal");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<FieldErrors<"title" | "dueDate" | "caseId">>({});

  const targetCaseId = newCaseId || activeMatter.id || matters[0]?.id || "";
  const materias = [...new Set(deadlines.map((item) => item.materia).filter(Boolean))];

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

  async function addDeadline(input: { title: string; dueDate: string; kind?: DeadlineKind; source?: string }) {
    const selectedMatter = matters.find((entry) => entry.id === targetCaseId);
    if (!targetCaseId || !selectedMatter) {
      setActionError("Primero cree o seleccione un caso para vincular el plazo.");
      return false;
    }
    setSaving(true);
    setActionError(null);
    const res = await createDeadline({
      matterId: selectedMatter.id,
      title: input.title,
      dueDate: input.dueDate,
      kind: input.kind ?? newKind,
      materia: selectedMatter.area,
      source: input.source ?? "Alta manual",
    });
    setSaving(false);
    if (!res.ok) {
      setActionError(res.error || "No se pudo guardar el plazo.");
      return false;
    }
    return true;
  }

  return (
    <Page>
      <PageHeader
        title="Radar de plazos"
        description={`Vencimientos procesales y contractuales al ${formatLongDate(TODAY)}.`}
        help="Los días hábiles excluyen sábados, domingos y feriados nacionales del Perú. La cuenta regresiva se calcula con la fecha de Lima."
      />

      {actionError && <p className="mt-3 text-sm text-alto">{actionError}</p>}

      <div className="lx-tabs mt-4" role="tablist" aria-label="Vistas de plazos">
        {([
          ["todos", "Todos"],
          ["critico", "Crítico"],
          ["proximo", "Próximo"],
          ["vigente", "Vigente"],
          ["cumplido", "Cumplido"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={status === value} className="lx-tab" onClick={() => setStatus(value)}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <select aria-label="Tipo de plazo" value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="lx-select lx-select-inline max-w-full">
          <option value="todos">Procesal y contractual</option>
          <option value="procesal">Procesal</option>
          <option value="contractual">Contractual</option>
        </select>
        <select aria-label="Materia" value={materia} onChange={(event) => setMateria(event.target.value)} className="lx-select lx-select-inline max-w-full">
          <option value="todas">Todas las materias</option>
          {materias.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select aria-label="Expediente" value={matterId} onChange={(event) => setMatterId(event.target.value)} className="lx-select lx-select-inline max-w-full">
          <option value="todos">Todos los expedientes</option>
          {matters.map((matter) => (
            <option key={matter.id} value={matter.id}>
              {casePrimaryLabel(matter)} · {matter.representedParty}
            </option>
          ))}
        </select>
      </div>

      <div className="lx-table-wrap mt-4 hidden md:block">
        <table className="lx-table min-w-[760px]">
          <thead>
            <tr>
              <th>Plazo</th>
              <th>Expediente</th>
              <th>Tipo</th>
              <th>Vence</th>
              <th>Cuenta</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-sm text-ink-2">
                  {pendingSync && syncStatus === "loading" ? (
                    <span role="status" aria-busy="true">Cargando plazos…</span>
                  ) : pendingSync ? (
                    <LoadError message="No se pudieron cargar los plazos." onRetry={retrySync} />
                  ) : (
                    "No hay plazos registrados con estos filtros."
                  )}
                </td>
              </tr>
            )}
            {rows.map((item) => {
              const current = deadlineStatus(item, TODAY);
              const left = countdown(item, TODAY);
              const matter = matters.find((entry) => entry.id === item.matterId);
              return (
                <tr key={item.id}>
                  <td>
                    <p>{item.title}</p>
                    <p className="cite mt-1 text-tinta">{item.source}</p>
                  </td>
                  <td>{matter ? `${casePrimaryLabel(matter)} · ${matter.representedParty}` : "Sin expediente"}</td>
                  <td className="capitalize">{item.kind}</td>
                  <td className="whitespace-nowrap tabular-nums">{dayMonthYear(item.dueDate)}</td>
                  <td className="text-sm tabular-nums text-ink-2">
                    {item.done ? (
                      "Cumplido"
                    ) : (
                      <>
                        <span className="block whitespace-nowrap text-ink">{countdownLabel(left).main}</span>
                        <span className="block whitespace-nowrap text-[13px]">{countdownLabel(left).business}</span>
                      </>
                    )}
                  </td>
                  <td>
                    <StatusText tone={current === "critico" ? "high" : current === "proximo" ? "medium" : "low"}>
                      {statusLabel[current]}
                    </StatusText>
                  </td>
                  <td>
                    <div className="lx-row-actions flex items-center gap-2">
                      {!item.done && (
                        <button
                          type="button"
                          className="lx-icon-btn text-primary-text" aria-label="Marcar cumplido" title="Marcar cumplido"
                          onClick={async () => {
                            const res = await toggleDeadline(item.id, true);
                            if (!res.ok) setActionError(res.error || "No se pudo marcar como cumplido.");
                          }}
                        >
<CircleCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
</button>
                      )}
                      <button
                        type="button"
                        className="lx-icon-btn text-alto" aria-label="Eliminar plazo" title="Eliminar plazo"
                        onClick={async () => {
                          const res = await removeDeadline(item.id);
                          if (!res.ok) setActionError(res.error || "No se pudo eliminar el plazo.");
                        }}
                      >
<Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 space-y-3 md:hidden">
        {rows.length === 0 && (
          <li className="lx-card p-4 text-sm text-ink-2">
            {pendingSync && syncStatus === "loading" ? "Cargando plazos…" : pendingSync ? <LoadError message="No se pudieron cargar los plazos." onRetry={retrySync} /> : "No hay plazos con estos filtros."}
          </li>
        )}
        {rows.map((item) => {
          const current = deadlineStatus(item, TODAY);
          const left = countdown(item, TODAY);
          const matter = matters.find((entry) => entry.id === item.matterId);
          return (
            <li key={item.id} className="lx-card min-w-0 p-4">
              <p className="break-words text-sm font-medium">{item.title}</p>
              <p className="cite mt-1 break-words text-tinta">{item.source}</p>
              <p className="mt-2 break-words text-xs text-ink-2">{matter ? casePrimaryLabel(matter) + " · " + matter.representedParty : "Sin expediente"}</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><dt className="text-ink-3">Tipo</dt><dd className="capitalize">{item.kind}</dd></div>
                <div><dt className="text-ink-3">Vence</dt><dd className="whitespace-nowrap tabular-nums">{dayMonthYear(item.dueDate)}</dd></div>
                <div className="col-span-2"><dt className="text-ink-3">Cuenta</dt><dd>{item.done ? "Cumplido" : `${countdownLabel(left).main} · ${countdownLabel(left).business}`}</dd></div>
                <div><dt className="text-ink-3">Estado</dt><dd className="mt-1"><StatusText tone={current === "critico" ? "high" : current === "proximo" ? "medium" : "low"}>{statusLabel[current]}</StatusText></dd></div>
              </dl>
              <div className="mt-3 flex items-center gap-4">
                {!item.done && (
                  <button
                    type="button"
                    className="lx-icon-btn text-primary-text" aria-label="Marcar cumplido" title="Marcar cumplido"
                    onClick={async () => {
                      const res = await toggleDeadline(item.id, true);
                      if (!res.ok) setActionError(res.error || "No se pudo marcar como cumplido.");
                    }}
                  >
<CircleCheck className="h-4 w-4" aria-hidden="true" />
</button>
                )}
                <button
                  type="button"
                  className="lx-icon-btn text-alto" aria-label="Eliminar plazo" title="Eliminar plazo"
                  onClick={async () => {
                    const res = await removeDeadline(item.id);
                    if (!res.ok) setActionError(res.error || "No se pudo eliminar el plazo.");
                  }}
                >
<Trash2 className="h-4 w-4" aria-hidden="true" />
</button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <form
          noValidate
          className="lx-card p-6"
          onSubmit={async (event) => {
            event.preventDefault();
            const next = compactErrors<"title" | "dueDate" | "caseId">({
              title: requiredText(title, "Describe el plazo."),
              dueDate: dateError(dueDate),
              caseId: requiredText(targetCaseId, "Selecciona un expediente."),
            });
            setFormErrors(next);
            if (hasErrors(next)) return;
            const ok = await addDeadline({ title: title.trim(), dueDate });
            if (ok) setTitle("");
          }}
        >
          <h2 className="text-sm font-medium">Agregar plazo</h2>
          <label className="mt-3 block text-sm">Expediente *
            <select
              value={targetCaseId}
              onChange={(event) => setNewCaseId(event.target.value)}
              aria-invalid={Boolean(formErrors.caseId) || undefined}
              className="lx-select mt-1"
            >
              <option value="">Selecciona un expediente</option>
              {matters.map((matter) => (
                <option key={matter.id} value={matter.id}>
                  {casePrimaryLabel(matter)} · {matter.representedParty}
                </option>
              ))}
            </select>
            {formErrors.caseId && <span className="mt-1 block text-xs text-alto">{formErrors.caseId}</span>}
          </label>
          <label className="mt-2 block text-sm">Descripción *
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Descripción" aria-invalid={Boolean(formErrors.title) || undefined} className="lx-input mt-1" />
            {formErrors.title && <span className="mt-1 block text-xs text-alto">{formErrors.title}</span>}
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block text-sm">Fecha de vencimiento *
              <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-invalid={Boolean(formErrors.dueDate) || undefined} className="lx-input mt-1" />
              {formErrors.dueDate && <span className="mt-1 block text-xs text-alto">{formErrors.dueDate}</span>}
            </label>
            <label className="block text-sm">Tipo
              <select value={newKind} onChange={(event) => setNewKind(event.target.value as DeadlineKind)} className="lx-select mt-1">
                <option value="procesal">Procesal</option>
                <option value="contractual">Contractual</option>
              </select>
            </label>
          </div>
          <button type="submit" disabled={saving} className="lx-btn lx-btn-primary mt-3">
            {saving ? "Guardando…" : "Guardar plazo"}
          </button>
        </form>
        <div className="lx-card p-6">
          <h2 className="text-sm font-medium">Extraer plazos de un texto</h2>
          <textarea value={paste} onChange={(event) => setPaste(event.target.value)} className="lx-textarea mt-3" placeholder="Pega una resolución o un correo con fechas." />
          <button
            type="button"
            disabled={saving}
            className="lx-btn lx-btn-secondary mt-3"
            onClick={async () => {
              if (!targetCaseId) {
                setActionError("Primero cree o seleccione un expediente antes de extraer plazos.");
                return;
              }
              const found = extractDeadlines(paste, targetCaseId);
              if (!found.length) {
                setActionError("No se encontraron fechas válidas en el texto pegado.");
                return;
              }
              for (const item of found) {
                await addDeadline({ title: item.title, dueDate: item.dueDate, kind: item.kind, source: item.source });
              }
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

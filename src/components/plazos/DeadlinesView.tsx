"use client";

import { CircleCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { countdown, deadlineStatus, extractDeadlines, statusLabel } from "@/lib/modules/deadlines";
import type { DeadlineKind, DeadlineStatus } from "@/lib/modules/types";
import { opsSync, syncDeadlinesFromServer, useOps } from "@/lib/store/ops";
import { LoadError } from "@/components/ui/LoadState";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { formatLongDate } from "@/lib/dates";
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
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3">
                    <p>{item.title}</p>
                    <p className="cite mt-1 text-tinta">{item.source}</p>
                  </td>
                  <td className="px-3 py-3 text-sm">{matter ? `${casePrimaryLabel(matter)} · ${matter.representedParty}` : "Sin expediente"}</td>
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
                    <div className="flex items-center gap-3">
                      {!item.done && (
                        <button
                          type="button"
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-primary-text" aria-label="Marcar cumplido" title="Marcar cumplido"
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
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-alto" aria-label="Eliminar plazo" title="Eliminar plazo"
                        onClick={async () => {
                          const res = await removeDeadline(item.id);
                          if (!res.ok) setActionError(res.error || "No se pudo eliminar el plazo.");
                        }}
                      >
<Trash2 className="h-4 w-4" aria-hidden="true" />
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
          <li className="rounded-[12px] border border-border bg-card p-4 text-sm text-ink-2">
            {pendingSync && syncStatus === "loading" ? "Cargando plazos…" : pendingSync ? <LoadError message="No se pudieron cargar los plazos." onRetry={retrySync} /> : "No hay plazos con estos filtros."}
          </li>
        )}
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
              <div className="mt-3 flex items-center gap-4">
                {!item.done && (
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-primary-text" aria-label="Marcar cumplido" title="Marcar cumplido"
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
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 text-alto" aria-label="Eliminar plazo" title="Eliminar plazo"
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
          className="rounded-[12px] border border-border bg-card p-4"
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
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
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
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Descripción" aria-invalid={Boolean(formErrors.title) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm" />
            {formErrors.title && <span className="mt-1 block text-xs text-alto">{formErrors.title}</span>}
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block text-sm">Fecha de vencimiento *
              <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-invalid={Boolean(formErrors.dueDate) || undefined} className="mt-1 w-full rounded-md border border-border px-3 py-2 text-sm" />
              {formErrors.dueDate && <span className="mt-1 block text-xs text-alto">{formErrors.dueDate}</span>}
            </label>
            <label className="block text-sm">Tipo
              <select value={newKind} onChange={(event) => setNewKind(event.target.value as DeadlineKind)} className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
                <option value="procesal">Procesal</option>
                <option value="contractual">Contractual</option>
              </select>
            </label>
          </div>
          <button type="submit" disabled={saving} className="mt-3 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-60">
            {saving ? "Guardando…" : "Guardar plazo"}
          </button>
        </form>
        <div className="rounded-[12px] border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Extraer plazos de un texto</h2>
          <textarea value={paste} onChange={(event) => setPaste(event.target.value)} className="mt-3 min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm" placeholder="Pega una resolución o un correo con fechas." />
          <button
            type="button"
            disabled={saving}
            className="mt-3 rounded-md border border-border px-3 py-2 text-sm disabled:opacity-60"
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

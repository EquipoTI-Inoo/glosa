"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { matters } from "@/lib/data/matters";
import { lawyerRates } from "@/lib/data/timesheet";
import { downloadText, entryAmount, formatMoney, timesheetCsv } from "@/lib/modules/timesheet";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useOps } from "@/lib/store/ops";
import { mondayIndex } from "@/lib/modules/calendar";
import { addDays, limaToday } from "@/lib/time";
import { Page, PageHeader } from "@/components/ui/PageHeader";

export function TimesheetView() {
  // Fecha real en America/Lima; la semana empieza el lunes.
  const [TODAY] = useState(() => limaToday());
  const weekStart = addDays(TODAY, -mondayIndex(TODAY));
  const params = useSearchParams();
  const { session } = useAuth();
  const { entries, setEntries } = useOps();
  const lawyer = session?.name ?? "Mateo Ríos";
  const rates = lawyerRates[lawyer] ?? lawyerRates["Mateo Ríos"];
  const [matterId, setMatterId] = useState(params.get("matter") ?? matters[0].id);
  const [task, setTask] = useState(params.get("task") ?? "Trabajo del asunto");
  const [narrative, setNarrative] = useState(params.get("glosa") ?? "");
  const [minutes, setMinutes] = useState(params.get("minutes") ?? "30");
  const [currency, setCurrency] = useState<"PEN" | "USD">("PEN");

  const dayTotal = entries.filter((entry) => entry.date === TODAY).reduce((sum, entry) => sum + entry.minutes, 0);
  const week = entries.filter((entry) => entry.date >= weekStart && entry.date <= TODAY);
  const weekTotal = week.reduce((sum, entry) => sum + entry.minutes, 0);
  const amount = useMemo(
    () => week.reduce((sum, entry) => sum + (entry.currency === "PEN" ? entryAmount(entry) : entryAmount(entry) * 3.75), 0),
    [week],
  );

  return (
    <Page>
      <PageHeader
        title="Horas facturables"
        actions={
          <button type="button" className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-surface-2" onClick={() => downloadText("horas-lexia.csv", timesheetCsv(entries))}>
            Exportar CSV
          </button>
        }
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <article className="rounded-[12px] border border-border bg-card px-4 py-3">
          <p className="text-xs text-ink-2">Hoy</p>
          <p className="mt-1 font-serif text-3xl tabular-nums">{(dayTotal / 60).toFixed(1)} h</p>
        </article>
        <article className="rounded-[12px] border border-border bg-card px-4 py-3">
          <p className="text-xs text-ink-2">Semana</p>
          <p className="mt-1 font-serif text-3xl tabular-nums">{(weekTotal / 60).toFixed(1)} h</p>
        </article>
        <article className="rounded-[12px] border border-border bg-card px-4 py-3">
          <p className="text-xs text-ink-2">Estimado semanal (S/)</p>
          <p className="mt-1 font-serif text-3xl tabular-nums">{formatMoney(amount, "PEN")}</p>
        </article>
      </div>

      <form
        className="mt-4 grid gap-2 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setEntries([
            {
              id: `hrs-${Date.now()}`,
              date: TODAY,
              matterId,
              lawyer,
              task,
              narrative: narrative || task,
              minutes: Number(minutes) || 0,
              currency,
              rate: currency === "PEN" ? rates.pen : rates.usd,
            },
            ...entries,
          ]);
        }}
      >
        <label className="text-sm">
          Expediente
          <select value={matterId} onChange={(event) => setMatterId(event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2">
            {matters.map((matter) => (
              <option key={matter.id} value={matter.id}>
                {matter.tag || matter.title} · {matter.client}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Tarea
          <input value={task} onChange={(event) => setTask(event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm md:col-span-2">
          Glosa facturable
          <input value={narrative} onChange={(event) => setNarrative(event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          Minutos
          <input value={minutes} onChange={(event) => setMinutes(event.target.value)} className="mt-1 w-full rounded-md border border-border px-3 py-2" />
        </label>
        <label className="text-sm">
          Moneda
          <select value={currency} onChange={(event) => setCurrency(event.target.value as "PEN" | "USD")} className="mt-1 w-full rounded-md border border-border px-3 py-2">
            <option value="PEN">Soles</option>
            <option value="USD">Dólares</option>
          </select>
        </label>
        <button type="submit" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground md:col-span-2">
          Registrar tiempo
        </button>
      </form>

      <div className="mt-4 overflow-x-auto rounded-[12px] border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border text-xs text-ink-2">
            <tr>
              <th className="px-3 py-2 font-medium">Fecha</th>
              <th className="px-3 py-2 font-medium">Abogado</th>
              <th className="px-3 py-2 font-medium">Tarea</th>
              <th className="px-3 py-2 font-medium">Glosa</th>
              <th className="px-3 py-2 font-medium">Tiempo</th>
              <th className="px-3 py-2 font-medium">Monto</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-b border-border last:border-0">
                <td className="px-3 py-2 tabular-nums">{entry.date}</td>
                <td className="px-3 py-2">{entry.lawyer}</td>
                <td className="px-3 py-2">{entry.task}</td>
                <td className="px-3 py-2">{entry.narrative}</td>
                <td className="px-3 py-2 tabular-nums">{entry.minutes} min</td>
                <td className="px-3 py-2 tabular-nums">{formatMoney(entryAmount(entry), entry.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}

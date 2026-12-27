"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Download, Plus } from "lucide-react";
import { buildAgendaEvents, generateIcsCalendar, type AgendaEvent, type AgendaEventKind } from "@/lib/modules/agenda";
import { useOps } from "@/lib/store/ops";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

const SEED_HEARINGS: AgendaEvent[] = [
  {
    id: "aud-1",
    kind: "audiencia",
    title: "Audiencia de pruebas — Desalojo comercial",
    date: "2026-12-28",
    time: "10:00",
    matterId: "mat-1",
    detail: "14.° Juzgado Civil de Lima · Mesa virtual SINOE",
  },
  {
    id: "aud-2",
    kind: "audiencia",
    title: "Vista de la causa — Apelación Indecopi",
    date: "2027-01-06",
    time: "15:30",
    matterId: "mat-2",
    detail: "Sala Especializada en Protección al Consumidor",
  },
];

export function AgendaView() {
  const { matters } = useWorkspace();
  const { deadlines, milestones } = useOps();
  const [customEvents, setCustomEvents] = useState<AgendaEvent[]>(SEED_HEARINGS);
  const [matterFilter, setMatterFilter] = useState<string>("Todos");
  const [kindFilter, setKindFilter] = useState<AgendaEventKind | "Todos">("Todos");

  // Formulario rápido
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2026-12-29");
  const [kind, setKind] = useState<AgendaEventKind>("audiencia");
  const [matterId, setMatterId] = useState(matters[0]?.id ?? "mat-1");
  const [detail, setDetail] = useState("");

  const allEvents = useMemo(
    () => buildAgendaEvents(deadlines, milestones, customEvents),
    [deadlines, milestones, customEvents],
  );

  const visibleEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (matterFilter !== "Todos" && ev.matterId !== matterFilter) return false;
      if (kindFilter !== "Todos" && ev.kind !== kindFilter) return false;
      return true;
    });
  }, [allEvents, matterFilter, kindFilter]);

  function addEvent(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !date) return;
    const item: AgendaEvent = {
      id: `ev-${Date.now()}`,
      kind,
      title: title.trim(),
      date,
      matterId,
      detail: detail.trim() || "Evento registrado desde Agenda del estudio.",
    };
    setCustomEvents((prev) => [...prev, item]);
    setTitle("");
    setDetail("");
  }

  function downloadIcs() {
    const ics = generateIcsCalendar(visibleEvents);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agenda-lexia.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  function matterLabel(id: string) {
    const found = matters.find((m) => m.id === id);
    return found ? `${casePrimaryLabel(found)} · ${found.representedParty}` : "Estudio";
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
        Gestión del despacho
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-serif text-3xl">Agenda y calendario</h1>
          <span className="rounded-[12px] bg-risk-medium-soft px-2 py-0.5 text-xs text-risk-medium">Demo</span>
        </div>
        <button
          type="button"
          onClick={downloadIcs}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-2"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Exportar calendario (.ics)
        </button>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-ink-2">
        Consolida plazos procesales, audiencias y reuniones del estudio por expediente, con exportación compatible con Google Calendar y Outlook.
      </p>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        {/* Lista cronológica */}
        <section className="space-y-4">
          <div className="grid gap-3 rounded-[12px] border border-border bg-card p-3.5 sm:grid-cols-2">
            <label className="text-xs text-ink-2">
              Expediente / caso
              <select
                value={matterFilter}
                onChange={(e) => setMatterFilter(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-ink"
              >
                <option value="Todos">Todos los expedientes</option>
                {matters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {casePrimaryLabel(m)} · {m.representedParty}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-ink-2">
              Tipo de evento
              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value as AgendaEventKind | "Todos")}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm text-ink"
              >
                <option value="Todos">Todos</option>
                <option value="audiencia">Audiencias</option>
                <option value="plazo">Plazos</option>
                <option value="hito">Hitos procesales</option>
              </select>
            </label>
          </div>

          <ul className="space-y-2.5">
            {visibleEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-[12px] border border-border bg-card p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={
                        ev.kind === "audiencia"
                          ? "badge-risk badge-risk-high"
                          : ev.kind === "plazo"
                            ? "badge-risk badge-risk-medium"
                            : "rounded bg-tinta-subtle px-2 py-0.5 text-tinta"
                      }
                    >
                      {ev.kind === "audiencia" ? "Audiencia" : ev.kind === "plazo" ? "Plazo" : "Hito"}
                    </span>
                    <span className="text-ink-2">{matterLabel(ev.matterId)}</span>
                  </div>
                  <p className="mt-1.5 font-medium text-sm text-ink">{ev.title}</p>
                  <p className="mt-0.5 text-xs text-ink-2">{ev.detail}</p>
                </div>
                <div className="text-right">
                  <p className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-ink">
                    <CalendarDays className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
                    {ev.date}
                  </p>
                  {ev.time && <p className="text-[11px] tabular-nums text-ink-3">{ev.time} h</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Nuevo evento */}
        <form onSubmit={addEvent} className="h-fit rounded-[12px] border border-border bg-card p-4 space-y-3">
          <h2 className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
            <Plus className="h-4 w-4 text-primary-text" aria-hidden="true" />
            Programar audiencia o evento
          </h2>

          <label className="block text-xs text-ink-2">
            Título *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej.: Audiencia de conciliación · Exp. 0412-2026"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block text-xs text-ink-2">
              Fecha *
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
              />
            </label>
            <label className="block text-xs text-ink-2">
              Tipo
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as AgendaEventKind)}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
              >
                <option value="audiencia">Audiencia</option>
                <option value="hito">Hito / reunión</option>
                <option value="plazo">Plazo</option>
              </select>
            </label>
          </div>

          <label className="block text-xs text-ink-2">
            Expediente vinculado
            <select
              value={matterId}
              onChange={(e) => setMatterId(e.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink"
            >
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {casePrimaryLabel(m)} · {m.representedParty}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs text-ink-2">
            Sala, juzgado o notas
            <textarea
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Enlace SINOE, juzgado o asistentes…"
              className="mt-1 w-full rounded-md border border-border bg-surface p-2.5 text-sm text-ink"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-fg hover:opacity-95"
          >
            Agregar a la agenda
          </button>
        </form>
      </div>
    </div>
  );
}

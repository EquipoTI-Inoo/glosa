"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Download, List, Plus, X } from "lucide-react";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { buildAgendaEvents, generateIcsCalendar, type AgendaEvent, type AgendaEventKind } from "@/lib/modules/agenda";
import {
  WEEKDAYS_SHORT,
  buildMonthGrid,
  dayTitle,
  eventTone,
  groupEventsByDate,
  monthOf,
  monthTitle,
  shiftMonth,
  shortDate,
  type EventTone,
  type MonthRef,
} from "@/lib/modules/calendar";
import { cn } from "@/lib/cn";
import { casePrimaryLabel } from "@/lib/cases/display";
import { opsSync, syncDeadlinesFromServer, useOps } from "@/lib/store/ops";
import { LoadError } from "@/components/ui/LoadState";
import { useWorkspace } from "@/lib/store/workspace";
import { addDays, limaToday } from "@/lib/time";
import { compactErrors, dateError, hasErrors, isTime, requiredText, type FieldErrors } from "@/lib/forms/validate";

type ViewMode = "calendario" | "lista";

const TONE: Record<EventTone, { label: string; chip: string; dot: string }> = {
  audiencia: { label: "Audiencia", chip: "bg-primary-subtle text-primary-text", dot: "bg-primary" },
  critico: { label: "Plazo crítico", chip: "bg-risk-high-soft text-risk-high", dot: "bg-risk-high-solid" },
  proximo: { label: "Plazo próximo", chip: "bg-risk-medium-soft text-risk-medium", dot: "bg-risk-medium-solid" },
  vigente: { label: "Plazo vigente", chip: "bg-risk-low-soft text-risk-low", dot: "bg-risk-low-solid" },
  cumplido: { label: "Plazo cumplido", chip: "bg-surface-2 text-ink-3 line-through", dot: "bg-ink-3/50" },
  hito: { label: "Hito", chip: "bg-surface-2 text-ink-2", dot: "bg-ink-3" },
};

const LEGEND: EventTone[] = ["audiencia", "critico", "proximo", "vigente", "hito"];

const fieldClass = "mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm text-ink";

function ToneBadge({ tone }: { tone: EventTone }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[8px] px-1.5 py-0.5 text-[12px] font-medium", TONE[tone].chip)}>
      {TONE[tone].label}
    </span>
  );
}

function EventItem({
  ev,
  tone,
  matter,
  showDate,
}: {
  ev: AgendaEvent;
  tone: EventTone;
  matter: string;
  showDate?: boolean;
}) {
  return (
    <li className="rounded-[12px] border border-border bg-card p-3.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <ToneBadge tone={tone} />
        {showDate && (
          <span className="inline-flex items-center gap-1 tabular-nums text-ink-2">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {shortDate(ev.date)}
          </span>
        )}
        {ev.time && <span className="tabular-nums text-ink-2">{ev.time} h</span>}
      </div>
      <p className={cn("mt-1.5 text-sm font-medium text-ink", ev.done && "text-ink-3 line-through")}>{ev.title}</p>
      <p className="mt-0.5 text-xs text-ink-2">{matter}</p>
      <details className="mt-1.5 text-xs text-ink-2">
        <summary className="cursor-pointer select-none text-primary-text">Ver detalle</summary>
        <p className="mt-1">{ev.detail}</p>
        <div className="mt-1.5 flex flex-wrap gap-3">
          <Link href={`/casos/${ev.matterId}`} className="text-primary-text underline-offset-2 hover:underline">
            Abrir caso
          </Link>
          {ev.kind === "plazo" && (
            <Link href="/plazos" className="text-primary-text underline-offset-2 hover:underline">
              Ver en radar de plazos
            </Link>
          )}
        </div>
      </details>
    </li>
  );
}

export function AgendaView() {
  const { matters } = useWorkspace();
  const { deadlines, milestones, customEvents, setCustomEvents, createDeadline } = useOps();
  const syncStatus = opsSync.useStatus();
  const [today] = useState(() => limaToday());
  const [view, setView] = useState<ViewMode>("calendario");
  const [month, setMonth] = useState<MonthRef>(() => monthOf(today));
  const [selected, setSelected] = useState(today);
  const [matterFilter, setMatterFilter] = useState<string>("Todos");
  const [kindFilter, setKindFilter] = useState<AgendaEventKind | "Todos">("Todos");
  const [formOpen, setFormOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);

  // Formulario rápido
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [kind, setKind] = useState<AgendaEventKind>("audiencia");
  const [matterId, setMatterId] = useState(matters[0]?.id ?? "");
  const [detail, setDetail] = useState("");
  const [time, setTime] = useState("");
  const [eventErrors, setEventErrors] = useState<FieldErrors<"title" | "date" | "time">>({});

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

  const byDate = useMemo(() => groupEventsByDate(visibleEvents), [visibleEvents]);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const selectedEvents = byDate.get(selected) ?? [];

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${selected}"]`)?.focus();
  }, [selected, month]);

  function selectDay(iso: string, focus = false) {
    setSelected(iso);
    const ref = monthOf(iso);
    if (ref.year !== month.year || ref.month !== month.month) setMonth(ref);
    if (focus) focusPending.current = true;
  }

  function goToday() {
    selectDay(today);
  }

  function onGridKey(event: KeyboardEvent<HTMLDivElement>) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in step) {
      event.preventDefault();
      selectDay(addDays(selected, step[event.key]), true);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectDay(today, true);
    }
  }

  function openForm(forDate: string) {
    setDate(forDate);
    setFormOpen(true);
  }

  async function addEvent(event: React.FormEvent) {
    event.preventDefault();
    const next = compactErrors<"title" | "date" | "time">({
      title: requiredText(title, "Ingresa el título del evento."),
      date: dateError(date),
      time: time && !isTime(time) ? "Ingresa una hora válida." : null,
    });
    setEventErrors(next);
    if (hasErrors(next)) return;
    const selectedMatterId = matterId || matters[0]?.id || "";
    if (kind === "plazo" && selectedMatterId) {
      const targetMatter = matters.find((m) => m.id === selectedMatterId);
      await createDeadline({
        matterId: selectedMatterId,
        title: title.trim(),
        dueDate: date,
        kind: "procesal",
        materia: targetMatter?.area ?? "",
        source: detail.trim() || "Registrado desde Agenda",
      });
    } else {
      const item: AgendaEvent = {
        id: `ev-${Date.now()}`,
        kind,
        title: title.trim(),
        date,
        time: time || undefined,
        matterId: selectedMatterId,
        detail: detail.trim() || "Registrado desde Agenda.",
      };
      setCustomEvents([...customEvents, item]);
    }
    setTitle("");
    setDetail("");
    setTime("");
    setEventErrors({});
    selectDay(date);
    if (view === "calendario") setFormOpen(false);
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

  const form = (
    <form noValidate onSubmit={addEvent} className="space-y-3 rounded-[12px] border border-border bg-card p-4" aria-label="Nuevo evento">
      <div className="flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Plus className="h-4 w-4 text-primary-text" aria-hidden="true" />
          Nuevo evento
        </h2>
        {view === "calendario" && (
          <button
            type="button"
            onClick={() => setFormOpen(false)}
            className="rounded-md p-1 text-ink-3 hover:bg-surface-2 hover:text-ink"
            aria-label="Cerrar formulario"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <label className="block text-xs text-ink-2">
        Título *
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej.: Audiencia de conciliación"
          aria-invalid={Boolean(eventErrors.title) || undefined}
          className={fieldClass}
        />
        {eventErrors.title && <span className="mt-1 block text-xs text-alto">{eventErrors.title}</span>}
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-xs text-ink-2">
          Fecha *
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(eventErrors.date) || undefined} className={fieldClass} />
          {eventErrors.date && <span className="mt-1 block text-xs text-alto">{eventErrors.date}</span>}
        </label>
        <label className="block text-xs text-ink-2">
          Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value as AgendaEventKind)} className={fieldClass}>
            <option value="audiencia">Audiencia</option>
            <option value="hito">Hito o reunión</option>
            <option value="plazo">Plazo</option>
          </select>
        </label>
      </div>

      <label className="block text-xs text-ink-2">
        Hora
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-invalid={Boolean(eventErrors.time) || undefined} className={fieldClass} />
        {eventErrors.time && <span className="mt-1 block text-xs text-alto">{eventErrors.time}</span>}
      </label>

      <label className="block text-xs text-ink-2">
        Expediente
        <select value={matterId} onChange={(e) => setMatterId(e.target.value)} className={fieldClass}>
          {matters.map((m) => (
            <option key={m.id} value={m.id}>
              {casePrimaryLabel(m)} · {m.representedParty}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs text-ink-2">
        Notas
        <textarea
          rows={2}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="Juzgado, enlace SINOE o asistentes"
          className={fieldClass}
        />
      </label>

      <button type="submit" className="w-full rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-fg hover:opacity-95">
        Agregar a la agenda
      </button>
    </form>
  );

  const selectClass = "rounded-md border border-border bg-card px-2.5 py-1.5 text-sm text-ink";

  return (
    <Page>
      <PageHeader
        title="Agenda"
        description="Plazos, audiencias e hitos de tus expedientes."
        actions={
          <>
            <button
              type="button"
              onClick={() => openForm(view === "calendario" ? selected : today)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-fg hover:opacity-95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nuevo evento
            </button>
            <button
              type="button"
              onClick={downloadIcs}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink hover:bg-surface-2 sm:h-8 sm:w-8"
              aria-label="Exportar .ics"
              title="Exportar .ics (compatible con Google Calendar y Outlook)"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        }
      />

      {/* Barra de herramientas: vista + filtros */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Tipo de vista" className="inline-flex rounded-[10px] border border-border bg-card p-0.5">
          {(
            [
              { id: "calendario", label: "Calendario", icon: CalendarDays },
              { id: "lista", label: "Lista", icon: List },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const active = view === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setView(option.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm transition",
                  active ? "bg-primary text-primary-fg" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {option.label}
              </button>
            );
          })}
        </div>
        <select
          value={matterFilter}
          onChange={(e) => setMatterFilter(e.target.value)}
          aria-label="Filtrar por expediente"
          className={cn(selectClass, "min-w-0 max-w-full flex-1 sm:max-w-[280px] sm:flex-none")}
        >
          <option value="Todos">Todos los expedientes</option>
          {matters.map((m) => (
            <option key={m.id} value={m.id}>
              {casePrimaryLabel(m)} · {m.representedParty}
            </option>
          ))}
        </select>
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as AgendaEventKind | "Todos")}
          aria-label="Filtrar por tipo de evento"
          className={selectClass}
        >
          <option value="Todos">Todos los tipos</option>
          <option value="audiencia">Audiencias</option>
          <option value="plazo">Plazos</option>
          <option value="hito">Hitos</option>
        </select>
      </div>

      {view === "calendario" ? (
        <div className="lx-dock-stack mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 rounded-[16px] border border-border bg-card p-2.5 sm:p-4" aria-label="Calendario mensual">
            <div className="flex items-center justify-between gap-2 px-1 pb-3">
              <h2 className="font-display text-lg font-bold text-ink" aria-live="polite">
                {monthTitle(month)}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, -1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-ink-2 hover:bg-surface-2 hover:text-ink"
                  aria-label="Mes anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className="h-8 rounded-md border border-border px-3 text-sm text-ink hover:bg-surface-2"
                  aria-label="Ir a hoy"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-ink-2 hover:bg-surface-2 hover:text-ink"
                  aria-label="Mes siguiente"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 pb-1" aria-hidden="true">
              {WEEKDAYS_SHORT.map((day) => (
                <div key={day} className="px-1 text-center text-[12px] font-medium text-ink-3 sm:text-left">
                  {day}
                </div>
              ))}
            </div>

            <div ref={gridRef} className="grid grid-cols-7 gap-1" onKeyDown={onGridKey}>
              {weeks.flat().map((cell) => {
                const events = byDate.get(cell.iso) ?? [];
                const isToday = cell.iso === today;
                const isSelected = cell.iso === selected;
                const label = `${dayTitle(cell.iso)}${isToday ? ", hoy" : ""}, ${
                  events.length === 0 ? "sin eventos" : events.length === 1 ? "1 evento" : `${events.length} eventos`
                }`;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    data-iso={cell.iso}
                    aria-label={label}
                    aria-pressed={isSelected}
                    aria-current={isToday ? "date" : undefined}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => selectDay(cell.iso)}
                    className={cn(
                      "flex min-h-[52px] min-w-0 flex-col items-center gap-1 rounded-[10px] border p-1 text-left transition sm:min-h-[96px] sm:items-stretch sm:p-1.5",
                      isSelected
                        ? "border-primary bg-primary-subtle/60 ring-1 ring-primary"
                        : "border-transparent hover:border-border hover:bg-surface-2/60",
                      !cell.inMonth && "opacity-45",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12.5px] tabular-nums",
                        isToday ? "bg-primary font-semibold text-primary-fg" : "text-ink",
                      )}
                    >
                      {cell.day}
                    </span>
                    {/* Móvil: puntos */}
                    {events.length > 0 && (
                      <span className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                        {events.slice(0, 3).map((ev) => (
                          <span key={ev.id} className={cn("h-1.5 w-1.5 rounded-full", TONE[eventTone(ev, today)].dot)} />
                        ))}
                      </span>
                    )}
                    {/* Tablet/desktop: chips */}
                    <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                      {events.slice(0, 2).map((ev) => (
                        <span
                          key={ev.id}
                          className={cn("truncate rounded-[6px] px-1.5 py-0.5 text-[12px] leading-tight", TONE[eventTone(ev, today)].chip)}
                        >
                          {ev.time ? `${ev.time} ` : ""}
                          {ev.title}
                        </span>
                      ))}
                      {events.length > 2 && <span className="px-1 text-[12px] text-ink-3">+{events.length - 2} más</span>}
                    </span>
                  </button>
                );
              })}
            </div>

            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[12px] text-ink-2" aria-label="Leyenda">
              {LEGEND.map((tone) => (
                <li key={tone} className="inline-flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 rounded-full", TONE[tone].dot)} aria-hidden="true" />
                  {TONE[tone].label}
                </li>
              ))}
            </ul>
          </section>

          <aside className="min-w-0 space-y-3" aria-label="Eventos del día seleccionado">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-ink first-letter:uppercase">{dayTitle(selected)}</h2>
                <p className="text-xs text-ink-2">
                  {selected === today ? "Hoy · " : ""}
                  {selectedEvents.length === 0
                    ? "Sin eventos"
                    : selectedEvents.length === 1
                      ? "1 evento"
                      : `${selectedEvents.length} eventos`}
                </p>
              </div>
              {!formOpen && (
                <button
                  type="button"
                  onClick={() => openForm(selected)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-ink hover:bg-surface-2"
                  aria-label={`Agregar evento el ${dayTitle(selected)}`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Agregar
                </button>
              )}
            </div>
            {formOpen && form}
            {selectedEvents.length > 0 ? (
              <ul className="space-y-2">
                {selectedEvents.map((ev) => (
                  <EventItem key={ev.id} ev={ev} tone={eventTone(ev, today)} matter={matterLabel(ev.matterId)} />
                ))}
              </ul>
            ) : (
              !formOpen && (
                <p className="rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-ink-3">
                  Nada programado para este día.
                </p>
              )
            )}
          </aside>
        </div>
      ) : (
        <div className="lx-dock-stack mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0" aria-label="Lista de eventos">
            {visibleEvents.length === 0 && !deadlines.length && syncStatus === "error" ? (
              <LoadError
                message="No se pudieron cargar los plazos de la agenda."
                onRetry={() => {
                  opsSync.set("loading");
                  void syncDeadlinesFromServer();
                }}
              />
            ) : visibleEvents.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-ink-3" role={!deadlines.length && syncStatus === "loading" ? "status" : undefined}>
                {!deadlines.length && syncStatus === "loading" ? "Cargando agenda…" : "No hay eventos con estos filtros."}
              </p>
            ) : (
              <ul className="space-y-2">
                {visibleEvents.map((ev) => (
                  <EventItem key={ev.id} ev={ev} tone={eventTone(ev, today)} matter={matterLabel(ev.matterId)} showDate />
                ))}
              </ul>
            )}
          </section>
          <div className="min-w-0">{form}</div>
        </div>
      )}
    </Page>
  );
}

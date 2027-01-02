/**
 * Utilidades puras para la vista de calendario mensual de Agenda.
 * Todas las fechas son calendario (AAAA-MM-DD) sin hora; se opera en UTC para
 * que el día no cambie por la zona horaria del navegador. "Hoy" se obtiene con
 * limaToday() (America/Lima) en la vista.
 */

import type { AgendaEvent } from "@/lib/modules/agenda";

export const WEEKDAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;

export type MonthRef = { year: number; month: number }; // month 1-12

export function monthOf(iso: string): MonthRef {
  const [year, month] = iso.split("-").map(Number);
  return { year, month };
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  const index = ref.year * 12 + (ref.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function isoFromParts(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function utc(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Índice de día de la semana con lunes = 0 … domingo = 6. */
export function mondayIndex(iso: string) {
  return (utc(iso).getUTCDay() + 6) % 7;
}

export type CalendarCell = { iso: string; day: number; inMonth: boolean };

/**
 * Semanas completas (lunes a domingo) que cubren el mes. Devuelve 4–6 filas de 7 celdas;
 * los días de meses vecinos llevan inMonth=false.
 */
export function buildMonthGrid(ref: MonthRef): CalendarCell[][] {
  const first = isoFromParts(ref.year, ref.month, 1);
  const daysInMonth = new Date(Date.UTC(ref.year, ref.month, 0)).getUTCDate();
  const lead = mondayIndex(first);
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const start = utc(first).getTime() - lead * 86_400_000;
  const cells: CalendarCell[] = [];
  for (let i = 0; i < total; i++) {
    const date = new Date(start + i * 86_400_000);
    cells.push({
      iso: date.toISOString().slice(0, 10),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() + 1 === ref.month,
    });
  }
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function monthTitle(ref: MonthRef) {
  const label = new Date(Date.UTC(ref.year, ref.month - 1, 1)).toLocaleDateString("es-PE", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** "lunes, 28 de diciembre de 2026" (para aria-label y encabezados). */
export function dayTitle(iso: string) {
  return utc(iso).toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "28 dic." para listas compactas. */
export function shortDate(iso: string) {
  return utc(iso).toLocaleDateString("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function dayMonthYear(iso: string) {
  return utc(iso).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function groupEventsByDate(events: AgendaEvent[]) {
  const map = new Map<string, AgendaEvent[]>();
  for (const event of events) {
    const list = map.get(event.date);
    if (list) list.push(event);
    else map.set(event.date, [event]);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99") || a.title.localeCompare(b.title, "es"));
  }
  return map;
}

export type EventTone = "audiencia" | "critico" | "proximo" | "vigente" | "cumplido" | "hito";

/** Tono visual según tipo y, para plazos, según urgencia/estado respecto de hoy. */
export function eventTone(event: AgendaEvent, today: string): EventTone {
  if (event.kind === "audiencia") return "audiencia";
  if (event.kind === "hito") return "hito";
  if (event.done) return "cumplido";
  const days = Math.round((utc(event.date).getTime() - utc(today).getTime()) / 86_400_000);
  if (days <= 3) return "critico";
  if (days <= 10) return "proximo";
  return "vigente";
}

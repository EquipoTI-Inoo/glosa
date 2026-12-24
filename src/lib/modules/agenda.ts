import type { Deadline, Milestone } from "@/lib/modules/types";

export type AgendaEventKind = "plazo" | "hito" | "audiencia";

export type AgendaEvent = {
  id: string;
  kind: AgendaEventKind;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  matterId: string;
  detail: string;
  done?: boolean;
};

export function buildAgendaEvents(
  deadlines: Deadline[],
  milestones: Milestone[],
  customEvents: AgendaEvent[] = [],
): AgendaEvent[] {
  const items: AgendaEvent[] = [
    ...deadlines.map((d) => ({
      id: `dl-${d.id}`,
      kind: "plazo" as const,
      title: d.title,
      date: d.dueDate,
      matterId: d.matterId,
      detail: `${d.source} · ${d.materia} (${d.kind})`,
      done: d.done,
    })),
    ...milestones.map((m) => ({
      id: `ms-${m.id}`,
      kind: "hito" as const,
      title: m.title,
      date: m.date,
      matterId: m.matterId,
      detail: `${m.source} (${m.folio}) · ${m.summary}`,
    })),
    ...customEvents,
  ];

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "es"));
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function generateIcsCalendar(events: AgendaEvent[], calendarName = "Agenda LexIA"): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LexIA//Agenda Juridica//ES",
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
  ];

  for (const ev of events) {
    const dt = ev.date.replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@lexia.legal`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${escapeIcs(`[${ev.kind.toUpperCase()}] ${ev.title}`)}`,
      `DESCRIPTION:${escapeIcs(ev.detail)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

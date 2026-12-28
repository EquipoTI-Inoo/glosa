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
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function formatUtcStamp(date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function generateIcsCalendar(events: AgendaEvent[], calendarName = "Agenda LexIA", now = new Date()): string {
  const stamp = formatUtcStamp(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LexIA//Agenda Juridica//ES",
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
  ];

  for (const ev of events) {
    const dt = ev.date.replace(/-/g, "");
    const timeMatch = ev.time ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(ev.time.trim()) : null;
    const dtStart = timeMatch
      ? `DTSTART;TZID=America/Lima:${dt}T${timeMatch[1]}${timeMatch[2]}00`
      : `DTSTART;VALUE=DATE:${dt}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@lexia.legal`,
      `DTSTAMP:${stamp}`,
      dtStart,
      `SUMMARY:${escapeIcs(`[${ev.kind.toUpperCase()}] ${ev.title}`)}`,
      `DESCRIPTION:${escapeIcs(ev.detail)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

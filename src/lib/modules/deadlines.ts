import { businessDaysBetween, calendarDaysBetween, extractDates } from "@/lib/dates";
import type { Deadline, DeadlineStatus } from "@/lib/modules/types";

export function deadlineStatus(deadline: Deadline, today: string): DeadlineStatus {
  if (deadline.done) return "cumplido";
  const days = calendarDaysBetween(today, deadline.dueDate);
  if (days <= 3) return "critico";
  if (days <= 10) return "proximo";
  return "vigente";
}

export function countdown(deadline: Deadline, today: string) {
  return {
    calendar: calendarDaysBetween(today, deadline.dueDate),
    business: businessDaysBetween(today, deadline.dueDate),
  };
}

export const statusLabel: Record<DeadlineStatus, string> = {
  critico: "Crítico",
  proximo: "Próximo",
  vigente: "Vigente",
  cumplido: "Cumplido",
};

export function extractDeadlines(text: string, matterId: string): Deadline[] {
  const dates = extractDates(text);
  const lines = text.split(/\n+/);
  return dates.map((date, index) => {
    const line =
      lines.find((item) => item.includes(date.raw)) ??
      text.slice(Math.max(0, text.indexOf(date.raw) - 80), text.indexOf(date.raw) + 80);
    const contractual = /contrato|renta|fianza|renovaci[oó]n|arrend/i.test(line);
    return {
      id: `ext-${date.iso}-${index}`,
      matterId,
      title: line.trim().slice(0, 140) || `Plazo del ${date.raw}`,
      dueDate: date.iso,
      kind: contractual ? "contractual" : "procesal",
      materia: contractual ? "Contractual" : "Procesal",
      source: "Texto pegado",
      done: false,
    };
  });
}

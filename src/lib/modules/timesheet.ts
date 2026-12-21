import type { TimeEntry } from "@/lib/modules/types";

export function entryAmount(entry: TimeEntry) {
  return (entry.minutes / 60) * entry.rate;
}

export function formatMoney(amount: number, currency: "PEN" | "USD") {
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function timesheetCsv(entries: TimeEntry[]) {
  const header = ["Fecha", "Expediente", "Abogado", "Tarea", "Glosa", "Minutos", "Moneda", "Tarifa", "Monto"];
  const rows = entries.map((entry) =>
    [
      entry.date,
      entry.matterId,
      entry.lawyer,
      entry.task,
      entry.narrative,
      String(entry.minutes),
      entry.currency,
      String(entry.rate),
      entryAmount(entry).toFixed(2),
    ]
      .map((value) => `"${value.replaceAll('"', '""')}"`)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

export function downloadText(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

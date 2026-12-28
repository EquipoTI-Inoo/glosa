export const LIMA_TIME_ZONE = "America/Lima";

const limaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: LIMA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Fecha calendario (YYYY-MM-DD) en Lima para el instante dado. */
export function limaDate(instant: Date | string | number = new Date()): string {
  const date = instant instanceof Date ? instant : new Date(instant);
  // en-CA ya produce AAAA-MM-DD; se arma con partes para no depender del formato.
  const parts = limaFormatter.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Hoy en Lima. */
export function limaToday(now: Date = new Date()): string {
  return limaDate(now);
}

export function daysBetween(from: string, to: string) {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

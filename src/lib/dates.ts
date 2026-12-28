import { isIsoDate } from "@/lib/validation";

const MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

/** Feriados nacionales fijos del Perú (MM-DD). */
const PERU_FIXED_HOLIDAYS = new Set([
  "01-01", // Año Nuevo
  "05-01", // Día del Trabajo
  "06-07", // Batalla de Arica y Día de la Bandera
  "06-29", // San Pedro y San Pablo
  "07-23", // Día de la Fuerza Aérea del Perú
  "07-28", // Fiestas Patrias
  "07-29", // Fiestas Patrias
  "08-06", // Batalla de Junín
  "08-30", // Santa Rosa de Lima
  "10-08", // Combate de Angamos
  "11-01", // Día de Todos los Santos
  "12-08", // Inmaculada Concepción
  "12-09", // Batalla de Ayacucho
  "12-25", // Navidad
]);

/** Calcula Domingo de Pascua gregoriano (algoritmo de Meeus/Jones/Butcher) en UTC. */
function easterSundayUtc(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

export function isPeruHoliday(dateUtc: Date): boolean {
  const iso = toIsoDate(dateUtc);
  if (PERU_FIXED_HOLIDAYS.has(iso.slice(5))) return true;
  const easter = easterSundayUtc(dateUtc.getUTCFullYear()).getTime();
  const holyThursday = toIsoDate(new Date(easter - 3 * 86_400_000));
  const goodFriday = toIsoDate(new Date(easter - 2 * 86_400_000));
  return iso === holyThursday || iso === goodFriday;
}

export function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatLongDate(value: string) {
  return parseIsoDate(value).toLocaleDateString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function calendarDaysBetween(fromIso: string, toIso: string) {
  const from = parseIsoDate(fromIso).getTime();
  const to = parseIsoDate(toIso).getTime();
  return Math.round((to - from) / 86_400_000);
}

export function businessDaysBetween(fromIso: string, toIso: string) {
  const step = calendarDaysBetween(fromIso, toIso) >= 0 ? 1 : -1;
  let cursor = parseIsoDate(fromIso);
  const end = parseIsoDate(toIso);
  let count = 0;
  while (cursor.getTime() !== end.getTime()) {
    cursor = new Date(cursor.getTime() + step * 86_400_000);
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6 && !isPeruHoliday(cursor)) count += step;
  }
  return count;
}

export function todayIso(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function extractDates(text: string) {
  const found: { iso: string; raw: string }[] = [];
  const numeric = text.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g);
  for (const match of numeric) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (isIsoDate(iso)) {
      found.push({ iso, raw: match[0] });
    }
  }
  const written = text.matchAll(/\b(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})\b/gi);
  for (const match of written) {
    const month = MONTHS[match[2].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()];
    if (!month) continue;
    const iso = `${match[3]}-${String(month).padStart(2, "0")}-${String(Number(match[1])).padStart(2, "0")}`;
    if (isIsoDate(iso)) {
      found.push({ iso, raw: match[0] });
    }
  }
  return found;
}

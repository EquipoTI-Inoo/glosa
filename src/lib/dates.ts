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
    if (day !== 0 && day !== 6) count += step;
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
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      found.push({
        iso: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        raw: match[0],
      });
    }
  }
  const written = text.matchAll(/\b(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})\b/gi);
  for (const match of written) {
    const month = MONTHS[match[2].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()];
    if (!month) continue;
    found.push({
      iso: `${match[3]}-${String(month).padStart(2, "0")}-${String(Number(match[1])).padStart(2, "0")}`,
      raw: match[0],
    });
  }
  return found;
}

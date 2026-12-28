import { describe, expect, it } from "vitest";
import {
  WEEKDAYS_SHORT,
  buildMonthGrid,
  eventTone,
  groupEventsByDate,
  mondayIndex,
  monthTitle,
  shiftMonth,
} from "../src/lib/modules/calendar";
import type { AgendaEvent } from "../src/lib/modules/agenda";
import { limaToday } from "../src/lib/time";

const base: AgendaEvent = { id: "x", kind: "plazo", title: "Plazo", date: "2026-12-30", matterId: "mat-1", detail: "" };

describe("calendario mensual", () => {
  it("semana empieza en lunes", () => {
    expect(WEEKDAYS_SHORT[0]).toBe("Lun");
    expect(WEEKDAYS_SHORT[6]).toBe("Dom");
    expect(mondayIndex("2026-12-28")).toBe(0); // lunes
    expect(mondayIndex("2027-01-03")).toBe(6); // domingo
  });

  it("diciembre 2026: semanas completas lunes→domingo", () => {
    const weeks = buildMonthGrid({ year: 2026, month: 12 });
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0][0].iso).toBe("2026-11-30"); // 1-dic-2026 es martes
    expect(weeks[0][1]).toMatchObject({ iso: "2026-12-01", day: 1, inMonth: true });
    const last = weeks[weeks.length - 1];
    expect(last[6].iso).toBe("2027-01-03");
    expect(weeks.flat().filter((cell) => cell.inMonth)).toHaveLength(31);
  });

  it("febrero que empieza en lunes cabe en 4 semanas", () => {
    expect(buildMonthGrid({ year: 2027, month: 2 })).toHaveLength(4);
  });

  it("navega meses cruzando años", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
    expect(monthTitle({ year: 2027, month: 1 })).toMatch(/^Enero/);
  });

  it("tono según tipo y urgencia", () => {
    const today = "2026-12-28";
    expect(eventTone({ ...base, date: "2026-12-30" }, today)).toBe("critico");
    expect(eventTone({ ...base, date: "2027-01-05" }, today)).toBe("proximo");
    expect(eventTone({ ...base, date: "2027-02-01" }, today)).toBe("vigente");
    expect(eventTone({ ...base, done: true }, today)).toBe("cumplido");
    expect(eventTone({ ...base, kind: "audiencia" }, today)).toBe("audiencia");
    expect(eventTone({ ...base, kind: "hito" }, today)).toBe("hito");
  });

  it("agrupa por día y ordena por hora", () => {
    const map = groupEventsByDate([
      { ...base, id: "b", time: "15:00" },
      { ...base, id: "a", time: "09:00" },
      { ...base, id: "c", date: "2026-12-31" },
    ]);
    expect(map.get("2026-12-30")?.map((e) => e.id)).toEqual(["a", "b"]);
    expect(map.get("2026-12-31")).toHaveLength(1);
  });

  it("hoy se calcula en America/Lima (UTC-5)", () => {
    // 03:00 UTC del 29-dic es todavía 28-dic en Lima.
    expect(limaToday(new Date("2026-12-29T03:00:00Z"))).toBe("2026-12-28");
    expect(limaToday(new Date("2026-12-29T05:30:00Z"))).toBe("2026-12-29");
  });
});

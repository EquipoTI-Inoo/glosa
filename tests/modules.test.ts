import { describe, expect, it } from "vitest";
import { businessDaysBetween } from "../src/lib/dates";
import { seedDeadlines } from "../src/lib/data/deadlines";
import { diligenceDocs } from "../src/lib/data/diligence";
import { seedPlaybook } from "../src/lib/data/playbook";
import { meetingExamples } from "../src/lib/data/meetings";
import { countdownLabel, deadlineStatus, extractDeadlines } from "../src/lib/modules/deadlines";
import { reviewDiligenceDoc } from "../src/lib/modules/diligence";
import { analyzeMeeting } from "../src/lib/modules/meetings";
import { playbookConflicts } from "../src/lib/modules/playbook";
import { sampleContracts } from "../src/lib/data/sample-contracts";

describe("módulos del estudio", () => {
  it("dice la cuenta regresiva en palabras", () => {
    expect(countdownLabel({ calendar: -9, business: -6 })).toEqual({ main: "Venció hace 9 días", business: "6 días hábiles" });
    expect(countdownLabel({ calendar: 1, business: 1 })).toEqual({ main: "En 1 día", business: "1 día hábil" });
    expect(countdownLabel({ calendar: 0, business: 0 }).main).toBe("Vence hoy");
  });

  it("marca como crítico un plazo a dos días", () => {
    expect(deadlineStatus(seedDeadlines[0], "2026-12-21")).toBe("critico");
  });

  it("cuenta días hábiles sin fines de semana", () => {
    expect(businessDaysBetween("2026-12-21", "2026-12-23")).toBe(2);
  });

  it("extrae un plazo desde texto pegado", () => {
    const found = extractDeadlines("Subsanar la demanda el 23/12/2026 ante el juzgado.", "mat-0064");
    expect(found[0]?.dueDate).toBe("2026-12-23");
  });

  it("arma acuerdos y riesgos desde la nota de arrendamiento", () => {
    const analysis = analyzeMeeting(meetingExamples[0].text);
    expect(analysis.agreements.length).toBeGreaterThan(0);
    expect(analysis.risks.length).toBeGreaterThan(0);
    expect(analysis.email).toContain("minuta");
  });

  it("detecta riesgo alto en el arrendamiento con monedas mezcladas", () => {
    const row = reviewDiligenceDoc(diligenceDocs[0]);
    expect(row.risk).toBe("alto");
    expect(row.cells.datos.value).toContain("Sin");
    expect(row.cells.vigencia.value).toMatch(/meses|hasta el/i);
    expect(row.cells.penalidad.value).toMatch(/80%/);
    expect(row.cells.monto.value).toBe("S/ 8,500");
  });

  it("cruza el arrendamiento con la línea roja del playbook", () => {
    const conflicts = playbookConflicts(sampleContracts[0].text, seedPlaybook);
    expect(conflicts.some((item) => item.title === "Penalidad máxima")).toBe(true);
    expect(conflicts.some((item) => item.title === "Datos personales")).toBe(true);
  });
});

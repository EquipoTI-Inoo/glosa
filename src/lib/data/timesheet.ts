import type { TimeEntry } from "@/lib/modules/types";

export const seedTimeEntries: TimeEntry[] = [
  {
    id: "hrs-1",
    date: "2026-12-21",
    matterId: "mat-0142",
    lawyer: "Mateo Ríos",
    task: "Revisión de contrato",
    narrative: "Revisión del arrendamiento de Miraflores y observaciones de renta y penalidad.",
    minutes: 90,
    currency: "PEN",
    rate: 380,
  },
  {
    id: "hrs-2",
    date: "2026-12-21",
    matterId: "mat-0064",
    lawyer: "Lucía Paredes",
    task: "Preparación de escrito",
    narrative: "Análisis de la Resolución N.° 2 y proyecto de subsanación.",
    minutes: 120,
    currency: "PEN",
    rate: 320,
  },
  {
    id: "hrs-3",
    date: "2026-12-18",
    matterId: "mat-0097",
    lawyer: "Elena Vargas",
    task: "Reunión de directorio",
    narrative: "Directorio sobre el NDA y la penalidad de la due diligence.",
    minutes: 60,
    currency: "USD",
    rate: 180,
  },
  {
    id: "hrs-4",
    date: "2026-12-17",
    matterId: "mat-0118",
    lawyer: "Mateo Ríos",
    task: "Redacción",
    narrative: "Ajuste de honorarios y cronograma de la locación ERP.",
    minutes: 75,
    currency: "PEN",
    rate: 380,
  },
];

export const lawyerRates: Record<string, { pen: number; usd: number }> = {
  "Elena Vargas": { pen: 650, usd: 180 },
  "Mateo Ríos": { pen: 380, usd: 110 },
  "Lucía Paredes": { pen: 320, usd: 95 },
};

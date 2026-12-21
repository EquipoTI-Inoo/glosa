import { sampleContracts } from "@/lib/data/sample-contracts";
import type { DiligenceDoc } from "@/lib/modules/types";

export const diligenceDocs: DiligenceDoc[] = [
  {
    id: "dd-arr",
    matterId: "mat-0142",
    name: "Arrendamiento Miraflores",
    text: sampleContracts[0].text,
  },
  {
    id: "dd-fianza",
    matterId: "mat-0142",
    name: "Carta fianza Banco Andino",
    text: `CARTA FIANZA N.° 441-2026
BANCO ANDINO DEL PERÚ
Afianzado: INVERSIONES ANDINAS DEL PACÍFICO S.A.C.
Beneficiario: INMOBILIARIA COSTA VERDE S.A.C.
Monto: S/ 25,500
Vigencia: hasta el 28 de diciembre de 2026.
La fianza garantiza el pago de la renta del local de Av. José Pardo 610, Miraflores.
No contiene cláusula arbitral. Controversias: jueces de Lima.
Tratamiento de datos: el banco declara cumplir la Ley 29733.`,
  },
  {
    id: "dd-loc",
    matterId: "mat-0118",
    name: "Locación ERP",
    text: sampleContracts[1].text,
  },
  {
    id: "dd-nda",
    matterId: "mat-0097",
    name: "NDA due diligence",
    text: sampleContracts[2].text,
  },
  {
    id: "dd-spa",
    matterId: "mat-0097",
    name: "Term sheet de adquisición",
    text: `TERM SHEET NO VINCULANTE
Comprador: FONDO AUSTRAL PARTNERS
Vendedor: INVERSIONES ANDINAS DEL PACÍFICO S.A.C.
Precio indicativo: US$ 4,200,000
Vigencia de exclusividad: 45 días desde el 16 de diciembre de 2026.
Penalidad por ruptura: US$ 80,000.
Controversias: arbitraje de derecho en la Cámara de Comercio de Lima.
Datos personales: las partes cumplirán la Ley 29733 durante el data room.`,
  },
  {
    id: "dd-lab",
    matterId: "mat-0081",
    name: "Contrato de trabajo modal",
    text: `CONTRATO DE TRABAJO SUJETO A MODALIDAD
Empleador: CORPORACIÓN PACÍFICO ANDINO S.A.C.
Trabajador: Rosa Quispe Huamán
Remuneración: S/ 4,800 mensuales
Plazo: del 1 de octubre de 2026 al 31 de marzo de 2027.
Penalidad: no aplica. El incumplimiento se rige por la LPCL.
Controversias: juzgados laborales de Lima.
Datos personales: el empleador tratará datos del trabajador conforme a la Ley 29733.`,
  },
];

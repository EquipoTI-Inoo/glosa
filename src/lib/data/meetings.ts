import type { MeetingExample } from "@/lib/modules/types";

export const meetingExamples: MeetingExample[] = [
  {
    id: "mtg-arr",
    title: "Negociación de arrendamiento",
    matterId: "mat-0142",
    text: `Reunión del 18 de diciembre de 2026 con Inversiones Andinas del Pacífico S.A.C.
Asistentes: Elena Vargas, Mateo Ríos y el gerente legal del cliente.

Se discutió la renta de S/ 8,500 y la pretensión de la arrendadora de cobrar US$ 8,500.
El cliente acepta mantener la renta en soles.
Acordamos: Mateo Ríos enviará la contrapropuesta el 22 de diciembre de 2026.
Acordamos: el cliente confirmará el monto de la carta fianza el 23 de diciembre de 2026.
Riesgo: la penalidad del 80% diario es desproporcionada y puede ser reducida.
Riesgo: no hay cláusula de datos personales conforme a la Ley 29733.
Pregunta: ¿la renovación automática opera si no se avisa con 60 días?
Pendiente: ¿quién asume el IGV de la renta?`,
  },
  {
    id: "mtg-dir",
    title: "Reunión de directorio",
    matterId: "mat-0097",
    text: `Directorio de Fondo Austral Partners, 16 de diciembre de 2026.
Se revisó el NDA con Inversiones Andinas del Pacífico S.A.C. para la due diligence.
Acordamos: Lucía Paredes preparará la matriz de documentos el 24 de diciembre de 2026.
Acordamos: Elena Vargas validará la cláusula de penalidad de US$ 250,000 el 26 de diciembre de 2026.
Riesgo: la penalidad puede ser excesiva frente al daño acreditado.
Riesgo: el pacto de arbitraje o jueces de Lima, a elección del demandante, es ambiguo.
Pregunta: ¿el fondo acepta arbitraje en la Cámara de Comercio de Lima?
Pendiente: confirmar si hay datos personales de trabajadores en el data room.`,
  },
  {
    id: "mtg-con",
    title: "Audiencia de conciliación",
    matterId: "mat-0064",
    text: `Audiencia de conciliación del 19 de diciembre de 2026, expediente de desalojo.
La demandada ofreció pagar S/ 18,000 en tres cuotas. La demandante rechazó el monto.
Acordamos: Lucía Paredes presentará el escrito de subsanación el 23 de diciembre de 2026.
Acordamos: el cliente remitirá el acta de entrega y la carta notarial el 22 de diciembre de 2026.
Riesgo: el acta dice que las llaves se entregaron el 12 de marzo y la carta notarial lo niega.
Riesgo: el monto reclamado de S/ 42,000 no coincide con la factura de S/ 36,500.
Pregunta: ¿hubo un pago parcial en abril que no está en la demanda?
Pendiente: ubicar el voucher bancario mencionado por la demandada.`,
  },
];

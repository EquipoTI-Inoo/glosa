import type { SampleContract } from "@/lib/types";

export const sampleContracts: SampleContract[] = [
  {
    id: "sample-arrendamiento",
    name: "Arrendamiento Miraflores (con incongruencias)",
    type: "Arrendamiento comercial",
    description:
      "Plazo contradictorio, monedas mezcladas, penalidad diaria desproporcionada, arbitraje ambiguo y ausencia de cláusula de datos personales.",
    text: `CONTRATO DE ARRENDAMIENTO COMERCIAL

Conste por el presente el contrato que celebran INMOBILIARIA COSTA VERDE S.A.C., con RUC 20443322110, y INVERSIONES ANDINAS DEL PACÍFICO S.A.C., con RUC 20559887766.

PRIMERA. BIEN
Se arrienda la oficina 802 de Av. José Pardo 610, Miraflores, Lima.

SEGUNDA. PLAZO
El plazo del arrendamiento es de doce (12) meses, desde el 1 de marzo de 2026 hasta el 28 de febrero de 2026. En la cláusula octava se indica, sin embargo, que el plazo total es de veinticuatro (24) meses.

TERCERA. RENTA
La renta mensual es de S/ 8,500. El arrendatario pagará US$ 8,500 dentro de los cinco primeros días de cada mes.

CUARTA. DEFINICIONES
Para efectos de este contrato, «Local Comercial» significa el inmueble descrito en la primera cláusula. «Horario de Atención» significa el intervalo de 8:00 a 20:00 horas.

QUINTA. PENALIDAD
En caso de incumplimiento, el arrendatario pagará una penalidad equivalente al 80% del valor total del contrato por cada día de retraso.

SEXTA. CONTROVERSIAS
Cualquier controversia se resolverá mediante arbitraje.

SÉPTIMA. REFERENCIAS
El detalle de las mejoras autorizadas consta en la cláusula 18 de este contrato.

OCTAVA. PLAZO TOTAL
El plazo total del arrendamiento es de veinticuatro (24) meses.

NOVENA. DOMICILIO
Las partes no fijan domicilio para notificaciones.

Firmado en Lima, marzo de 2026.
`,
  },
  {
    id: "sample-locacion",
    name: "Locación de servicios ERP (referencias rotas)",
    type: "Locación de servicios",
    description:
      "Definición no usada, remisión a cláusula inexistente y honorarios que no coinciden entre cláusulas.",
    text: `CONTRATO DE LOCACIÓN DE SERVICIOS

EL COMITENTE: CORPORACIÓN PACÍFICO ANDINO S.A.C., RUC 20551234876.
EL LOCADOR: ANDES DIGITAL CONSULTING S.A.C., RUC 20609871234.

PRIMERA. OBJETO
El locador implementará el ERP financiero descrito en el Anexo A.

SEGUNDA. DEFINICIONES
«Hito Crítico» significa la puesta en producción del módulo de tesorería.
«Usuario Clave» significa el colaborador designado por el comitente para la capacitación.

TERCERA. HONORARIOS
Los honorarios totales son S/ 48,000 más IGV.

CUARTA. FORMA DE PAGO
El comitente pagará S/ 62,000 más IGV según el cronograma de la cláusula 12.

QUINTA. PLAZO
El servicio se ejecutará en seis (6) meses.

SEXTA. CONFIDENCIALIDAD
Las partes guardarán reserva de la información del proyecto.

Firmado en Lima, diciembre de 2026.
`,
  },
  {
    id: "sample-nda",
    name: "NDA due diligence (revisión menor)",
    type: "Confidencialidad",
    description:
      "Acuerdo mayormente consistente, con una penalidad elevada y sin mecanismo de controversias completo.",
    text: `ACUERDO DE CONFIDENCIALIDAD

FONDO AUSTRAL PARTNERS y INVERSIONES ANDINAS DEL PACÍFICO S.A.C. intercambiarán información para evaluar una potencial adquisición.

PRIMERA. INFORMACIÓN RESERVADA
Es reservada toda información no pública revelada con ocasión de la evaluación.

SEGUNDA. USO
La parte receptora usará la información solo para la finalidad declarada.

TERCERA. PLAZO
El deber de reserva dura tres (3) años.

CUARTA. DATOS PERSONALES
Si la información incluye datos personales, las partes cumplirán la Ley 29733 y el DS 016-2024-JUS.

QUINTA. PENALIDAD
El incumplimiento obliga a pagar US$ 250,000, aun cuando el daño acreditado sea manifiestamente menor.

SEXTA. CONTROVERSIAS
Las partes podrán acudir a arbitraje o a los jueces de Lima, a elección del demandante, sin precisar sede ni reglamento.

Firmado en Lima, diciembre de 2026.
`,
  },
];

export function getSampleContract(id: string) {
  return sampleContracts.find((contract) => contract.id === id);
}

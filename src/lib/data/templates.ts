import type { ContractTemplate } from "@/lib/types";

const commonPartyVars = [
  {
    id: "ciudad",
    label: "Ciudad de celebración",
    type: "text" as const,
    group: "Celebración",
    required: true,
    defaultValue: "Lima",
  },
  {
    id: "fecha",
    label: "Fecha de celebración",
    type: "date" as const,
    group: "Celebración",
    required: true,
    defaultValue: "2026-12-20",
  },
  {
    id: "jurisdiccion",
    label: "Jurisdicción",
    type: "select" as const,
    group: "Celebración",
    required: true,
    defaultValue: "Lima",
    options: [
      { value: "Lima", label: "Jueces y tribunales de Lima" },
      { value: "arbitraje-ccl", label: "Arbitraje CCL, sede Lima" },
    ],
  },
];

export const templates: ContractTemplate[] = [
  {
    id: "locacion-servicios",
    name: "Locación de Servicios",
    summary:
      "Contrato civil para encargar un servicio independiente, con entregables, honorarios y autonomía del locador.",
    legalBasis: "Código Civil, artículos 1764 a 1770.",
    variables: [
      ...commonPartyVars,
      {
        id: "comitente_nombre",
        label: "Comitente — razón social",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Corporación Pacífico Andino S.A.C.",
      },
      {
        id: "comitente_ruc",
        label: "Comitente — RUC",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20551234876",
      },
      {
        id: "comitente_rep",
        label: "Comitente — representante",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "María Elena Quispe Rojas",
      },
      {
        id: "comitente_dni",
        label: "Comitente — DNI del representante",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "41222333",
      },
      {
        id: "locador_nombre",
        label: "Locador — nombre o razón social",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Andes Digital Consulting S.A.C.",
      },
      {
        id: "locador_ruc",
        label: "Locador — RUC",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20609871234",
      },
      {
        id: "servicio",
        label: "Descripción del servicio",
        type: "textarea",
        group: "Prestación",
        required: true,
        defaultValue:
          "implementación, parametrización y puesta en marcha de un sistema ERP financiero, incluyendo capacitación a usuarios clave",
      },
      {
        id: "plazo_meses",
        label: "Plazo (meses)",
        type: "number",
        group: "Prestación",
        required: true,
        defaultValue: "6",
      },
      {
        id: "moneda",
        label: "Moneda",
        type: "select",
        group: "Contraprestación",
        required: true,
        defaultValue: "S/",
        options: [
          { value: "S/", label: "Soles (S/)" },
          { value: "US$", label: "Dólares (US$)" },
        ],
      },
      {
        id: "honorarios",
        label: "Honorarios totales",
        type: "currency",
        group: "Contraprestación",
        required: true,
        defaultValue: "48000",
      },
      {
        id: "penalidad",
        label: "Penalidad diaria por atraso (%)",
        type: "number",
        group: "Contraprestación",
        defaultValue: "0.5",
      },
    ],
    clauses: [
      {
        id: "propiedad",
        title: "Propiedad intelectual de entregables",
        variant: "protectora",
        note: "Conviene cuando el comitente pagará por código, informes o diseños.",
        defaultOn: true,
        body: "Los entregables desarrollados específicamente para EL COMITENTE serán de su titularidad una vez pagados los honorarios. EL LOCADOR conserva sus herramientas, metodologías y conocimientos previos.",
      },
      {
        id: "no-laboral",
        title: "Declaración de autonomía e inexistencia de vínculo laboral",
        variant: "neutral",
        note: "No sustituye la primacía de la realidad: el locador debe conservar autonomía efectiva.",
        defaultOn: true,
        body: "Las partes declaran que EL LOCADOR actúa con autonomía técnica y organizativa. Este contrato no genera vínculo laboral, subordinación ni exclusividad, sin perjuicio de lo que resulte de los hechos.",
      },
      {
        id: "datos",
        title: "Protección de datos personales (Ley 29733)",
        variant: "protectora",
        note: "Incluir siempre que el locador acceda a datos de trabajadores, clientes o proveedores.",
        defaultOn: true,
        body: "Si EL LOCADOR accede a datos personales, lo hará como encargado, solo para ejecutar este contrato, con medidas de seguridad razonables, sin transferirlos a terceros no autorizados, y los devolverá o suprimirá al término. El tratamiento se sujeta a la Ley 29733 y al DS 016-2024-JUS.",
      },
    ],
    body: `CONTRATO DE LOCACIÓN DE SERVICIOS

Conste por el presente documento el Contrato de Locación de Servicios que celebran, de una parte, {{comitente_nombre}}, con RUC {{comitente_ruc}}, representada por {{comitente_rep}}, identificada con DNI {{comitente_dni}}, a quien en adelante se denominará EL COMITENTE; y, de la otra, {{locador_nombre}}, con RUC {{locador_ruc}}, a quien en adelante se denominará EL LOCADOR; en los términos siguientes:

PRIMERA. OBJETO
EL LOCADOR se obliga a prestar a favor de EL COMITENTE el siguiente servicio: {{servicio}}.

SEGUNDA. PLAZO
El plazo de ejecución es de {{plazo_meses}} meses, contados desde la fecha de suscripción, salvo prórroga escrita.

TERCERA. HONORARIOS
EL COMITENTE pagará a EL LOCADOR la suma de {{moneda}} {{honorarios}} más IGV, contra entregables y comprobante de pago, en la forma que las partes acuerden por escrito.

CUARTA. AUTONOMÍA
{{clause:no-laboral}}

QUINTA. PENALIDAD
Si EL LOCADOR se atrasa en un entregable por causa imputable, pagará una penalidad de {{penalidad}}% de los honorarios del hito afectado por cada día de retraso, hasta un máximo de 10% de dichos honorarios.

SEXTA. CONFIDENCIALIDAD
Las partes guardarán reserva sobre la información no pública a la que accedan con ocasión de este contrato.

{{clause:propiedad}}

{{clause:datos}}

SÉPTIMA. SOLUCIÓN DE CONTROVERSIAS
{{jurisdiccion_texto}}

OCTAVA. DOMICILIO
Las partes señalan como domicilios los consignados en este documento. Cualquier cambio deberá comunicarse por escrito.

Firmado en {{ciudad}}, el {{fecha}}.

_______________________________          _______________________________
EL COMITENTE                             EL LOCADOR
`,
  },
  {
    id: "nda",
    name: "Acuerdo de Confidencialidad (NDA)",
    summary:
      "Acuerdo bilateral para due diligence o evaluación comercial, con definición de información reservada y plazo de reserva.",
    legalBasis: "Código Civil (buena fe y responsabilidad) y Ley 29733 si hay datos personales.",
    variables: [
      ...commonPartyVars,
      {
        id: "parte_a",
        label: "Parte reveladora / Parte A",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Fondo Austral Partners",
      },
      {
        id: "parte_a_id",
        label: "Parte A — RUC o DNI",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20601112223",
      },
      {
        id: "parte_b",
        label: "Parte receptora / Parte B",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Inversiones Andinas del Pacífico S.A.C.",
      },
      {
        id: "parte_b_id",
        label: "Parte B — RUC o DNI",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20559887766",
      },
      {
        id: "finalidad",
        label: "Finalidad de la revelación",
        type: "textarea",
        group: "Objeto",
        required: true,
        defaultValue:
          "evaluar una potencial operación de adquisición de acciones y el intercambio de información financiera, laboral y comercial",
      },
      {
        id: "plazo_anios",
        label: "Plazo de reserva (años)",
        type: "number",
        group: "Objeto",
        required: true,
        defaultValue: "3",
      },
      {
        id: "moneda",
        label: "Moneda de la penalidad",
        type: "select",
        group: "Remedios",
        defaultValue: "US$",
        options: [
          { value: "S/", label: "Soles (S/)" },
          { value: "US$", label: "Dólares (US$)" },
        ],
      },
      {
        id: "penalidad",
        label: "Penalidad por incumplimiento",
        type: "currency",
        group: "Remedios",
        defaultValue: "25000",
      },
    ],
    clauses: [
      {
        id: "no-solicitacion",
        title: "No solicitación de personal clave",
        variant: "favorable",
        note: "Útil en due diligence. Revisar razonabilidad de plazo y alcance.",
        defaultOn: false,
        body: "Durante la vigencia de las conversaciones y por doce (12) meses posteriores, ninguna parte solicitará ni contratará, de modo directo, al personal clave de la otra que haya conocido con ocasión de este acuerdo, salvo consentimiento escrito.",
      },
      {
        id: "datos",
        title: "Datos personales incluidos en la información",
        variant: "protectora",
        note: "Imprescindible si el data room contiene planillas, DNI o datos de clientes.",
        defaultOn: true,
        body: "Si la información reservada incluye datos personales, la parte receptora los tratará solo para la finalidad declarada, con acceso restringido, y cumplirá la Ley 29733 y su reglamento. Queda prohibido usarlos para fines comerciales propios.",
      },
      {
        id: "devolucion",
        title: "Devolución o destrucción al cierre",
        variant: "neutral",
        note: "Facilita el cierre del data room si la operación no se concreta.",
        defaultOn: true,
        body: "A solicitud de la parte reveladora, la receptora devolverá o destruirá la información reservada, salvo copia de respaldo exigida por ley o por política interna de archivo, que permanecerá sujeta a confidencialidad.",
      },
    ],
    body: `ACUERDO DE CONFIDENCIALIDAD

En {{ciudad}}, el {{fecha}}, {{parte_a}}, identificada con {{parte_a_id}} (la "Parte A"), y {{parte_b}}, identificada con {{parte_b_id}} (la "Parte B"), celebran este Acuerdo de Confidencialidad.

PRIMERA. FINALIDAD
Las partes intercambiarán información para {{finalidad}}.

SEGUNDA. INFORMACIÓN RESERVADA
Es reservada toda información no pública, oral o escrita, revelada por una parte a la otra, incluyendo secretos comerciales, proyecciones, contratos y datos de personas naturales.

TERCERA. OBLIGACIONES
La parte receptora usará la información solo para la finalidad, la protegerá con diligencia no menor a la que usa para su propia información sensible y no la revelará a terceros, salvo asesores sujetos a deber de reserva.

CUARTA. EXCEPCIONES
No es reservada la información que sea pública sin infracción, que la receptora ya poseyera lícitamente o que deba revelarse por mandato legal, previa noticia razonable cuando esté permitido.

QUINTA. PLAZO
El deber de reserva se mantiene por {{plazo_anios}} años desde la revelación.

SEXTA. PENALIDAD
El incumplimiento imputable obliga a pagar {{moneda}} {{penalidad}}, sin perjuicio de la indemnización por el daño ulterior acreditado.

{{clause:datos}}

{{clause:devolucion}}

{{clause:no-solicitacion}}

SÉPTIMA. SOLUCIÓN DE CONTROVERSIAS
{{jurisdiccion_texto}}

_______________________________          _______________________________
PARTE A                                  PARTE B
`,
  },
  {
    id: "arrendamiento-comercial",
    name: "Arrendamiento Comercial",
    summary:
      "Arrendamiento de local u oficina, con merced, garantía, plazo determinado y reglas de restitución.",
    legalBasis: "Código Civil, artículos 1666 a 1712.",
    variables: [
      ...commonPartyVars,
      {
        id: "arrendador",
        label: "Arrendador",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Inmobiliaria Costa Verde S.A.C.",
      },
      {
        id: "arrendador_ruc",
        label: "Arrendador — RUC",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20443322110",
      },
      {
        id: "arrendatario",
        label: "Arrendatario",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Inversiones Andinas del Pacífico S.A.C.",
      },
      {
        id: "arrendatario_ruc",
        label: "Arrendatario — RUC",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20559887766",
      },
      {
        id: "inmueble",
        label: "Inmueble",
        type: "textarea",
        group: "Bien",
        required: true,
        defaultValue:
          "oficina 802 del edificio ubicado en Av. José Pardo 610, Miraflores, Lima, de 148 m²",
      },
      {
        id: "inicio",
        label: "Fecha de inicio",
        type: "date",
        group: "Plazo",
        required: true,
        defaultValue: "2027-01-01",
      },
      {
        id: "fin",
        label: "Fecha de término",
        type: "date",
        group: "Plazo",
        required: true,
        defaultValue: "2028-12-31",
      },
      {
        id: "moneda",
        label: "Moneda",
        type: "select",
        group: "Renta",
        required: true,
        defaultValue: "US$",
        options: [
          { value: "S/", label: "Soles (S/)" },
          { value: "US$", label: "Dólares (US$)" },
        ],
      },
      {
        id: "renta",
        label: "Renta mensual",
        type: "currency",
        group: "Renta",
        required: true,
        defaultValue: "2800",
      },
      {
        id: "garantia",
        label: "Garantía (meses de renta)",
        type: "number",
        group: "Renta",
        defaultValue: "2",
      },
    ],
    clauses: [
      {
        id: "reajuste",
        title: "Reajuste anual de la renta",
        variant: "neutral",
        note: "Pactar índice o porcentaje cierto para evitar controversias.",
        defaultOn: true,
        body: "La renta se reajustará cada doce (12) meses en 3%, salvo pacto escrito distinto. El reajuste se comunicará con treinta (30) días de anticipación.",
      },
      {
        id: "mejoras",
        title: "Mejoras y autorización previa",
        variant: "protectora",
        note: "Evita discusiones sobre mejoras útiles al término del contrato.",
        defaultOn: true,
        body: "EL ARRENDATARIO no realizará mejoras estructurales sin autorización escrita. Las mejoras autorizadas quedarán en beneficio del inmueble al término, sin reembolso, salvo pacto distinto.",
      },
      {
        id: "datos",
        title: "Datos de ocupantes y visitas",
        variant: "protectora",
        note: "Aplica si el arrendador administra accesos, cámaras o padrones de ocupantes.",
        defaultOn: false,
        body: "Los datos personales de ocupantes, trabajadores o visitas que una parte trate con ocasión de este contrato se usarán solo para la administración del inmueble y la seguridad, conforme a la Ley 29733.",
      },
    ],
    body: `CONTRATO DE ARRENDAMIENTO COMERCIAL

En {{ciudad}}, el {{fecha}}, {{arrendador}}, con RUC {{arrendador_ruc}} (EL ARRENDADOR), y {{arrendatario}}, con RUC {{arrendatario_ruc}} (EL ARRENDATARIO), celebran este contrato.

PRIMERA. BIEN
EL ARRENDADOR cede en arrendamiento el siguiente bien: {{inmueble}}.

SEGUNDA. DESTINO
El bien se destinará exclusivamente a oficina o actividad comercial lícita, quedando prohibido el uso habitacional o contrario al reglamento interno.

TERCERA. PLAZO
El plazo es determinado: desde el {{inicio}} hasta el {{fin}}. Vencido el plazo, EL ARRENDATARIO restituirá el bien, salvo renovación escrita. La continuación de hecho no opera sin el consentimiento del arrendador, conforme al artículo 1700 del Código Civil.

CUARTA. RENTA Y GARANTÍA
La renta mensual es de {{moneda}} {{renta}}, pagadera dentro de los cinco (5) primeros días de cada mes. EL ARRENDATARIO entrega una garantía equivalente a {{garantia}} meses de renta, que se devolverá al término, previa verificación del estado del bien y de las obligaciones pendientes.

QUINTA. SERVICIOS Y MANTENIMIENTO
EL ARRENDATARIO asume los servicios de energía, agua e internet, y el mantenimiento ordinario. EL ARRENDADOR asume las reparaciones estructurales no imputables al arrendatario.

SEXTA. PENALIDAD POR MORA
La mora en el pago de la renta genera un interés de 1.5% mensual, sin perjuicio de la resolución por falta de pago de dos mensualidades.

{{clause:reajuste}}

{{clause:mejoras}}

{{clause:datos}}

SÉPTIMA. SOLUCIÓN DE CONTROVERSIAS
{{jurisdiccion_texto}}

OCTAVA. DOMICILIOS
Las partes fijan domicilios en {{ciudad}} para toda notificación contractual.

_______________________________          _______________________________
EL ARRENDADOR                            EL ARRENDATARIO
`,
  },
  {
    id: "trabajo-modalidad",
    name: "Contrato de Trabajo Sujeto a Modalidad",
    summary:
      "Contrato modal por servicio específico, con causa objetiva, remuneración y jornada.",
    legalBasis: "TUO del D. Leg. 728, aprobado por DS 003-97-TR.",
    variables: [
      ...commonPartyVars,
      {
        id: "empleador",
        label: "Empleador",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Corporación Pacífico Andino S.A.C.",
      },
      {
        id: "empleador_ruc",
        label: "Empleador — RUC",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "20551234876",
      },
      {
        id: "trabajador",
        label: "Trabajador",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "Luis Alberto Huamán Díaz",
      },
      {
        id: "trabajador_dni",
        label: "Trabajador — DNI",
        type: "text",
        group: "Partes",
        required: true,
        defaultValue: "46778899",
      },
      {
        id: "cargo",
        label: "Cargo",
        type: "text",
        group: "Prestación",
        required: true,
        defaultValue: "Analista de implementación ERP",
      },
      {
        id: "causa",
        label: "Causa objetiva",
        type: "textarea",
        group: "Prestación",
        required: true,
        defaultValue:
          "servicio específico consistente en la implementación del módulo financiero del ERP durante el proyecto 2027, cuya duración es temporal y determinada",
      },
      {
        id: "inicio",
        label: "Fecha de inicio",
        type: "date",
        group: "Plazo",
        required: true,
        defaultValue: "2027-01-05",
      },
      {
        id: "fin",
        label: "Fecha de término",
        type: "date",
        group: "Plazo",
        required: true,
        defaultValue: "2027-07-04",
      },
      {
        id: "remuneracion",
        label: "Remuneración mensual (S/)",
        type: "currency",
        group: "Condiciones",
        required: true,
        defaultValue: "4500",
      },
      {
        id: "jornada",
        label: "Jornada",
        type: "text",
        group: "Condiciones",
        defaultValue: "48 horas semanales, de lunes a viernes",
      },
    ],
    clauses: [
      {
        id: "periodo-prueba",
        title: "Periodo de prueba",
        variant: "neutral",
        note: "El periodo de prueba legal es de tres meses, salvo pacto de ampliación en cargos de confianza o dirección, con los límites de ley.",
        defaultOn: true,
        body: "El periodo de prueba es de tres (3) meses, conforme a ley.",
      },
      {
        id: "confidencialidad",
        title: "Confidencialidad laboral",
        variant: "protectora",
        note: "Debe ser proporcional y no impedir el uso de la experiencia general del trabajador.",
        defaultOn: true,
        body: "EL TRABAJADOR guardará reserva sobre la información confidencial del empleador a la que acceda por razón del cargo, durante la relación y después de ella, sin perjuicio de su experiencia y conocimientos generales.",
      },
      {
        id: "datos",
        title: "Tratamiento de datos del trabajador",
        variant: "protectora",
        note: "El empleador trata datos del trabajador para la relación laboral y obligaciones legales.",
        defaultOn: true,
        body: "EL EMPLEADOR tratará los datos personales de EL TRABAJADOR para la ejecución de la relación laboral, el pago de remuneraciones y el cumplimiento de obligaciones legales, conforme a la Ley 29733.",
      },
    ],
    body: `CONTRATO DE TRABAJO SUJETO A MODALIDAD
(Servicio específico)

Conste por el presente el contrato que celebran {{empleador}}, con RUC {{empleador_ruc}} (EL EMPLEADOR), y {{trabajador}}, con DNI {{trabajador_dni}} (EL TRABAJADOR), en {{ciudad}}, el {{fecha}}.

PRIMERA. CAUSA OBJETIVA
EL EMPLEADOR contrata a EL TRABAJADOR bajo la modalidad de servicio específico, por la siguiente causa objetiva: {{causa}}.

SEGUNDA. CARGO
EL TRABAJADOR desempeñará el cargo de {{cargo}}, con las funciones propias de dicho puesto.

TERCERA. PLAZO
El contrato rige desde el {{inicio}} hasta el {{fin}}. La continuación de labores después del vencimiento, sin nuevo contrato modal válido, se sujetará a las consecuencias previstas en la legislación laboral.

CUARTA. REMUNERACIÓN Y JORNADA
La remuneración mensual es de S/ {{remuneracion}}. La jornada es {{jornada}}.

QUINTA. BENEFICIOS
EL TRABAJADOR percibirá los beneficios sociales que correspondan por ley durante la vigencia del contrato.

{{clause:periodo-prueba}}

{{clause:confidencialidad}}

{{clause:datos}}

SEXTA. DOMICILIO
Las partes señalan como domicilios los que aparecen en este documento.

SÉPTIMA. SOLUCIÓN DE CONTROVERSIAS
{{jurisdiccion_texto}}

_______________________________          _______________________________
EL EMPLEADOR                             EL TRABAJADOR
`,
  },
];

export function getTemplate(id: string) {
  return templates.find((template) => template.id === id);
}

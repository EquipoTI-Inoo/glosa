import type { Faq } from "@/lib/seo/jsonld";

export type MockupKey = "alexia" | "revisor" | "redactor" | "equipo" | "plazos" | "jurisprudencia" | "documental";

export type FeatureSection = { id?: string; h2: string; paragraphs: string[]; bullets?: string[] };

export type FeaturePageContent = {
  slug: string;
  path: string;
  crumb: string;
  title: string;
  description: string;
  h1: string;
  /** Parte del H1 que va en degradado (subcadena exacta). */
  h1Grad: string;
  eyebrow: string;
  lead: string;
  answer: { q: string; a: string };
  sections: FeatureSection[];
  mockup: MockupKey;
  notice?: string;
  faq: Faq[];
  faqTitle: string;
  related: { href: string; label: string }[];
  posts: string[];
};

export const FEATURE_PAGES: FeaturePageContent[] = [
  {
    slug: "revisor-de-contratos",
    path: "/funcionalidades/revisor-de-contratos",
    crumb: "Revisor de contratos",
    title: "Revisión de contratos con IA y redline | LexIA",
    description:
      "Revisa contratos con IA: detecta incongruencias, plazos invertidos y riesgos, compara el texto original con la alternativa sugerida y exporta a Word.",
    h1: "Revisión de contratos con IA y control de cambios (redline)",
    h1Grad: "control de cambios (redline)",
    eyebrow: "Revisor y redline",
    lead: "LexIA, plataforma de inteligencia jurídica para estudios en Perú, lee el contrato completo, ordena los hallazgos por severidad y te muestra cada propuesta en redline para que decidas cláusula por cláusula.",
    answer: {
      q: "¿Cómo funciona la revisión de contratos con IA en LexIA?",
      a: "Subes el contrato al expediente y LexIA lo analiza completo: detecta plazos invertidos, montos en monedas distintas, obligaciones sin contraparte y cláusulas omitidas. Cada hallazgo indica su severidad, enlaza a la cláusula exacta y propone una redacción alternativa en redline que el abogado acepta, edita o descarta antes de exportar a Word.",
    },
    sections: [
      {
        h2: "Hallazgos por severidad",
        paragraphs: [
          "Los hallazgos se agrupan en alta, media y baja severidad para que empieces por lo que puede bloquear la firma. La severidad es una propuesta de priorización: tú decides el orden real según el cliente y el momento de la negociación.",
        ],
        bullets: [
          "Alta: fechas incompatibles, montos contradictorios, moneda sin tipo de cambio.",
          "Media: obligaciones sin plazo, cláusulas de datos personales incompletas, penalidades ambiguas.",
          "Baja: remisiones internas rotas, definiciones duplicadas, formato.",
        ],
      },
      {
        h2: "Texto original frente a alternativa sugerida",
        paragraphs: [
          "Cada propuesta se presenta como un redline: lo eliminado aparece tachado y lo añadido, subrayado. No recibes un contrato reescrito en el que es difícil saber qué cambió, sino cambios puntuales vinculados a su hallazgo.",
        ],
      },
      {
        h2: "Cada hallazgo enlazado a su cláusula",
        paragraphs: [
          "Al abrir un hallazgo, el revisor salta a la cláusula correspondiente y resalta el pasaje. Si el hallazgo se apoya en una norma, la ficha aparece con su cita numerada para que la contrastes con la fuente oficial.",
        ],
      },
      {
        h2: "Aprobación del abogado antes de aplicar cambios",
        paragraphs: [
          "Ningún cambio se aplica solo. Aceptas, editas o descartas cada propuesta, y el historial de revisiones conserva qué se propuso y qué se decidió. Alexia propone, el abogado decide.",
        ],
      },
      {
        h2: "Exportación a Word",
        paragraphs: [
          "La versión revisada se exporta en formato .docx para seguir negociando con la contraparte o compartirla con el cliente en el flujo de trabajo habitual del estudio.",
        ],
      },
    ],
    mockup: "revisor",
    faqTitle: "Preguntas frecuentes sobre revisión de contratos",
    faq: [
      {
        q: "¿Qué tipos de contratos puede revisar LexIA?",
        a: "LexIA revisa contratos civiles y comerciales habituales, como arrendamientos, prestación de servicios, compraventas, confidencialidad o distribución, en formato Word o PDF. La calidad del análisis mejora cuando el documento incluye anexos y adendas, y cuando indicas el rol del cliente y el objetivo de la revisión antes de empezar.",
      },
      {
        q: "¿La IA modifica el contrato sin mi autorización?",
        a: "No. El revisor solo propone cambios en formato redline. Cada propuesta se acepta, edita o descarta de forma individual, y el historial conserva lo que se propuso y lo que se decidió. Ninguna modificación se incorpora al documento sin la aprobación del abogado responsable del expediente.",
      },
      {
        q: "¿Puedo comparar dos versiones del mismo contrato?",
        a: "Sí. Para comparar la versión que enviaste con la que devolvió la contraparte, el asistente documental de LexIA compara versiones cláusula a cláusula y resalta las diferencias. Después puedes llevar los cambios relevantes al revisor para evaluar su riesgo y proponer una respuesta.",
      },
    ],
    related: [
      { href: "/funcionalidades/asistente-documental", label: "Asistente documental" },
      { href: "/alexia", label: "Alexia" },
      { href: "/funcionalidades/redactor", label: "Redactor" },
    ],
    posts: ["revision-de-contratos-con-ia", "redaccion-de-escritos-legales-con-ia"],
  },
  {
    slug: "jurisprudencia-y-normas",
    path: "/funcionalidades/jurisprudencia-y-normas",
    crumb: "Jurisprudencia y normas",
    title: "Jurisprudencia, normas y biblioteca jurídica | LexIA",
    description:
      "Consulta jurisprudencia, normas y doctrina con búsqueda por operadores, filtros por materia y sentido del fallo, analytics y biblioteca con lector anotado.",
    h1: "Jurisprudencia, normas y biblioteca jurídica en un solo lugar",
    h1Grad: "en un solo lugar",
    eyebrow: "Jurisprudencia y normas",
    lead: "Busca criterios y normas con operadores lógicos y filtros, revisa la distribución de resultados con analytics y anota tus lecturas en la biblioteca virtual del estudio.",
    answer: {
      q: "¿Cómo se consultan jurisprudencia y normas en LexIA?",
      a: "En LexIA escribes la consulta en lenguaje natural o con operadores Y, O y NO, y filtras por materia, órgano, periodo y sentido del fallo. Cada resultado muestra su fundamento relevante y puede llevarse a la conversación con Alexia. El corpus del MVP es de demostración, así que toda cita se verifica en la fuente oficial.",
    },
    sections: [
      {
        h2: "Búsqueda con operadores lógicos y filtros",
        paragraphs: [
          "Combina términos con Y para exigirlos, O para alternativas y NO para excluir, y usa comillas para frases exactas. Los filtros por materia, órgano, periodo y sentido del fallo reducen el ruido antes de empezar a leer.",
        ],
      },
      {
        h2: "Analytics de resultados",
        paragraphs: [
          "El panel de analytics resume los resultados de tu búsqueda: distribución por sentido del fallo, por órgano y por año. Te ayuda a anticipar la posición contraria y a elegir qué resoluciones leer primero.",
        ],
      },
      {
        h2: "Biblioteca virtual con lector anotado",
        paragraphs: [
          "Guarda doctrina, normas y documentos de referencia en la biblioteca del estudio. El lector permite subrayar y anotar, y tus notas quedan disponibles para el equipo y para Alexia cuando trabaja en un caso.",
        ],
      },
      {
        h2: "Verificar siempre en la fuente oficial",
        paragraphs: [
          "LexIA acelera la búsqueda, pero el punto final es siempre la fuente oficial: los portales del Poder Judicial, del Tribunal Constitucional, el SPIJ o el diario oficial. Antes de citar, confirma número, órgano, fecha, fundamento y vigencia.",
        ],
      },
    ],
    mockup: "jurisprudencia",
    notice: "Corpus de demostración: verifica siempre en la fuente oficial.",
    faqTitle: "Preguntas frecuentes",
    faq: [
      {
        q: "¿LexIA reemplaza a los portales oficiales de jurisprudencia?",
        a: "No. LexIA ayuda a formular la búsqueda, filtrar resultados y leer el fundamento relevante, pero los portales oficiales del Poder Judicial, del Tribunal Constitucional y el SPIJ siguen siendo la fuente de verificación. El corpus del MVP es de demostración, por lo que toda resolución debe contrastarse allí antes de citarla.",
      },
      {
        q: "¿Qué operadores de búsqueda admite LexIA?",
        a: "LexIA admite los operadores lógicos Y, O y NO, además de comillas para buscar frases exactas. Puedes combinarlos con filtros por materia, órgano, periodo y sentido del fallo. Si prefieres, también puedes escribir la consulta en lenguaje natural y dejar que Alexia proponga los términos y filtros adecuados.",
      },
      {
        q: "¿Puedo guardar y anotar documentos en la biblioteca?",
        a: "Sí. La biblioteca virtual del estudio permite guardar doctrina, normas y documentos de referencia, subrayar pasajes y añadir notas. Las anotaciones quedan disponibles para el equipo según sus permisos, y Alexia puede usarlas como contexto cuando trabaja sobre un caso relacionado.",
      },
    ],
    related: [
      { href: "/fuentes-juridicas", label: "Fuentes jurídicas" },
      { href: "/alexia", label: "Alexia" },
      { href: "/funcionalidades/expedientes-y-plazos", label: "Expedientes y plazos" },
    ],
    posts: ["buscar-jurisprudencia-peruana-con-ia", "como-verificar-citas-ia-juridica"],
  },
  {
    slug: "redactor",
    path: "/funcionalidades/redactor",
    crumb: "Redactor",
    title: "Redactor jurídico con IA y plantillas peruanas | LexIA",
    description:
      "Redacta escritos y documentos con el Redactor de LexIA: plantillas peruanas, editor de documento y propuestas de Alexia que el abogado revisa y aprueba.",
    h1: "Redacción de escritos legales con IA, bajo tu revisión",
    h1Grad: "bajo tu revisión",
    eyebrow: "Redactor",
    lead: "Parte de una plantilla pensada para la práctica peruana, completa las variables del caso, recibe propuestas de Alexia con su fuente y exporta el documento a Word.",
    answer: {
      q: "¿Puede la IA redactar escritos legales?",
      a: "Sí, como asistente de borrador. En el Redactor de LexIA eliges una plantilla, Alexia completa las variables con los datos del expediente y propone redacción con sus fuentes a la vista. El abogado define la estrategia, revisa hechos y citas, aprueba cada propuesta y exporta el escrito final en formato .docx.",
    },
    sections: [
      {
        h2: "Plantillas peruanas",
        paragraphs: [
          "Las plantillas recogen la estructura y las formalidades habituales en la práctica peruana: cartas notariales, escritos, contratos y documentos societarios. Las variables (partes, RUC, montos en soles, fechas, plazos) se completan desde el expediente.",
        ],
      },
      {
        h2: "Editor de documento",
        paragraphs: [
          "El editor funciona como un procesador de textos: estilos, listas, tablas, alineación y tipografías. Lo que ves es lo que exportas a Word, sin pasos intermedios.",
        ],
      },
      {
        h2: "Propuestas de Alexia con fuentes a la vista",
        paragraphs: [
          "Alexia sugiere párrafos, fundamentos o precisiones con su cita numerada. Puedes abrir el pasaje antes de insertarlo y pedir variantes en otro tono o con otro enfoque.",
        ],
      },
      {
        h2: "Revisión y aprobación humana",
        paragraphs: [
          "Ninguna propuesta entra al documento sin tu aprobación. Antes de exportar, el Redactor te recuerda revisar las citas y la coherencia entre hechos, fundamentos y petitorio.",
        ],
      },
    ],
    mockup: "redactor",
    faqTitle: "Preguntas frecuentes sobre redacción con IA",
    faq: [
      {
        q: "¿Qué documentos puedo redactar con el Redactor de LexIA?",
        a: "Puedes redactar cartas notariales, escritos judiciales, contratos y otros documentos a partir de plantillas pensadas para la práctica peruana, o empezar desde un documento en blanco. Las variables del caso se completan desde el expediente y Alexia propone redacción con fuentes que el abogado revisa y aprueba.",
      },
      {
        q: "¿El documento final se puede editar en Word?",
        a: "Sí. El Redactor exporta en formato .docx, de modo que puedes abrir el documento en Word para dar el formato final, firmarlo y presentarlo. El editor de LexIA mantiene estilos, listas y tablas para que la versión exportada se vea igual que la que trabajaste en la plataforma.",
      },
      {
        q: "¿Cómo evito errores al redactar con IA?",
        a: "Prepara bien el contexto con documentos y hechos del caso, revisa cada dato contra el original, abre el pasaje de cada cita antes de aceptarla y contrasta las normas en la fuente oficial. Haz una lectura final completa para comprobar la coherencia entre hechos, fundamentos y petitorio antes de exportar.",
      },
    ],
    related: [
      { href: "/alexia", label: "Alexia" },
      { href: "/funcionalidades/revisor-de-contratos", label: "Revisor de contratos" },
      { href: "/funcionalidades/expedientes-y-plazos", label: "Expedientes y plazos" },
    ],
    posts: ["redaccion-de-escritos-legales-con-ia", "como-verificar-citas-ia-juridica"],
  },
  {
    slug: "asistente-documental",
    path: "/funcionalidades/asistente-documental",
    crumb: "Asistente documental",
    title: "Asistente documental jurídico con IA | LexIA",
    description:
      "Resume documentos, compara versiones cláusula a cláusula y ubica hallazgos con su referencia exacta con el asistente documental de LexIA para estudios.",
    h1: "Asistente documental jurídico: resume y compara documentos",
    h1Grad: "resume y compara documentos",
    eyebrow: "Asistente documental",
    lead: "Convierte documentos extensos en resúmenes útiles, compara versiones cláusula a cláusula y encuentra cada dato con su referencia exacta dentro del expediente.",
    answer: {
      q: "¿Qué hace el asistente documental de LexIA?",
      a: "El asistente documental de LexIA resume documentos jurídicos extensos, compara dos versiones de un contrato cláusula a cláusula y ubica hallazgos con su referencia exacta de página o cláusula. Sirve para preparar reuniones, responder a la contraparte y revisar cambios, siempre con el pasaje a la vista para que el abogado lo compruebe.",
    },
    sections: [
      {
        h2: "Resúmenes de documentos",
        paragraphs: [
          "Obtén un resumen estructurado de contratos, demandas, resoluciones o informes: partes, objeto, obligaciones, plazos, montos y puntos de atención. Cada punto del resumen enlaza al pasaje del que proviene.",
        ],
      },
      {
        h2: "Comparación de versiones cláusula a cláusula",
        paragraphs: [
          "Sube la versión enviada y la versión recibida. El asistente alinea las cláusulas, marca lo añadido, lo eliminado y lo modificado, y señala los cambios de fondo frente a los de forma.",
        ],
      },
      {
        h2: "Hallazgos con referencia exacta",
        paragraphs: [
          "Pregunta por un dato concreto —una penalidad, un plazo, una garantía— y el asistente te lleva a la página y cláusula donde aparece, con el texto literal en el panel de fuentes.",
        ],
      },
    ],
    mockup: "documental",
    faqTitle: "Preguntas frecuentes",
    faq: [
      {
        q: "¿Qué formatos de documento admite el asistente documental?",
        a: "El asistente documental trabaja con documentos en Word y PDF con texto seleccionable, que se cargan dentro del expediente del cliente. Para documentos escaneados sin texto, conviene obtener primero una versión con reconocimiento de caracteres, de modo que los resúmenes y las referencias de página sean precisos.",
      },
      {
        q: "¿En qué se diferencia del revisor de contratos?",
        a: "El revisor de contratos evalúa un contrato contra criterios de riesgo y propone cambios en redline. El asistente documental resume cualquier documento jurídico, compara versiones y localiza datos concretos. Se complementan: puedes comparar versiones con el asistente y luego evaluar los cambios relevantes con el revisor.",
      },
      {
        q: "¿Los resúmenes reemplazan la lectura del documento?",
        a: "No. Los resúmenes ayudan a orientarse y a preparar reuniones, pero cada punto enlaza al pasaje original para que lo compruebes. Antes de tomar una decisión o responder a la contraparte, lee las cláusulas relevantes completas y confirma que el resumen refleje con precisión lo que dice el documento.",
      },
    ],
    related: [
      { href: "/funcionalidades/revisor-de-contratos", label: "Revisor de contratos" },
      { href: "/alexia", label: "Alexia" },
      { href: "/funcionalidades/expedientes-y-plazos", label: "Expedientes y plazos" },
    ],
    posts: ["revision-de-contratos-con-ia", "inteligencia-artificial-para-abogados-peru"],
  },
  {
    slug: "expedientes-y-plazos",
    path: "/funcionalidades/expedientes-y-plazos",
    crumb: "Expedientes y plazos",
    title: "Gestión de expedientes, agenda y plazos legales | LexIA",
    description:
      "Organiza clientes, casos y documentos por expediente, coordina agenda y reuniones, y controla vencimientos procesales y contractuales con radar de plazos.",
    h1: "Gestión de expedientes, agenda y plazos para estudios jurídicos",
    h1Grad: "agenda y plazos",
    eyebrow: "Expedientes y plazos",
    lead: "Clientes, casos, documentos, notas, reuniones y vencimientos en un mismo lugar, para que Alexia y tu equipo trabajen siempre con el contexto completo del expediente.",
    answer: {
      q: "¿Cómo organiza LexIA los expedientes del estudio?",
      a: "LexIA organiza el trabajo por cliente y por caso: cada expediente reúne sus documentos, notas, fuentes, reuniones y plazos. La agenda y el radar de plazos muestran los vencimientos procesales y contractuales, y la cronología ordena los hechos. Así Alexia y el equipo trabajan con el contexto completo, según los permisos de cada perfil.",
    },
    sections: [
      {
        h2: "Clientes y casos",
        paragraphs: [
          "Registra clientes con su RUC o DNI y abre casos vinculados, con materia, contraparte, responsables y estado. Cada perfil ve los expedientes que le corresponden.",
        ],
      },
      {
        h2: "Documentos, notas y fuentes por caso",
        paragraphs: [
          "Contratos, escritos, resoluciones, notas internas y fuentes consultadas quedan dentro del expediente. Cuando consultas a Alexia desde un caso, trabaja con ese contexto sin que tengas que copiar nada.",
        ],
      },
      {
        id: "reuniones",
        h2: "Agenda y notas de reuniones",
        paragraphs: [
          "Programa audiencias, reuniones y tareas en la agenda del estudio. Las notas de reuniones —también las capturadas con la extensión de Chrome en Google Meet o Zoom— se vinculan al caso con sus acuerdos y pendientes.",
        ],
      },
      {
        h2: "Radar de plazos procesales y contractuales",
        paragraphs: [
          "El radar muestra los vencimientos ordenados por urgencia, con cuenta regresiva y el documento del que provienen. Puedes crear un agente de Equipo IA que observe los plazos y te avise con anticipación.",
        ],
      },
      {
        h2: "Cronología y contradicciones fácticas",
        paragraphs: [
          "La cronología ordena los hechos del caso con su fuente y ayuda a detectar contradicciones entre documentos, como fechas que no coinciden entre un contrato y una carta notarial.",
        ],
      },
    ],
    mockup: "plazos",
    faqTitle: "Preguntas frecuentes",
    faq: [
      {
        q: "¿LexIA calcula automáticamente los plazos procesales?",
        a: "LexIA registra los plazos del expediente y los ordena por urgencia en el radar, con cuenta regresiva y el documento de origen. El cómputo de cada plazo y su vencimiento deben ser confirmados por el abogado responsable, considerando días hábiles, feriados y la norma procesal aplicable al caso concreto.",
      },
      {
        q: "¿Puedo vincular reuniones de Meet o Zoom a un caso?",
        a: "Sí. Con la extensión de Chrome «LexIA · Alexia» puedes capturar reuniones de Google Meet y Zoom y convertirlas en notas del expediente, con acuerdos y pendientes. También puedes registrar reuniones manualmente en la agenda del estudio y vincularlas al cliente y al caso correspondiente.",
      },
      {
        q: "¿Quién puede ver cada expediente?",
        a: "El acceso se controla por perfil dentro de cada estudio. Socios, abogados y practicantes ven y modifican lo que su perfil permite, y la información de un estudio nunca se mezcla con la de otro. Así cada miembro del equipo trabaja solo con los expedientes que le corresponden.",
      },
    ],
    related: [
      { href: "/alexia#equipo-ia", label: "Equipo IA" },
      { href: "/funcionalidades/asistente-documental", label: "Asistente documental" },
      { href: "/seguridad", label: "Seguridad" },
    ],
    posts: ["inteligencia-artificial-para-abogados-peru", "redaccion-de-escritos-legales-con-ia"],
  },
];

export function getFeaturePage(slug: string) {
  const page = FEATURE_PAGES.find((p) => p.slug === slug);
  if (!page) throw new Error(`Página de funcionalidad desconocida: ${slug}`);
  return page;
}

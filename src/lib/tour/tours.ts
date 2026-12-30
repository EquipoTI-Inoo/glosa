/**
 * Recorridos guiados de Alexia: bienvenida y mini recorridos por módulo.
 * Lógica pura (sin DOM) para poder probarla.
 */

export type TourStep = {
  id: string;
  title: string;
  body: string;
  /**
   * Selectores CSS en orden de preferencia. El primero visible gana.
   * Sin objetivo: el globo se muestra centrado.
   */
  targets?: string[];
};

export type TourDef = {
  id: string;
  kind: "welcome" | "module";
  steps: TourStep[];
};

export const WELCOME_ID = "bienvenida";

const nav = (href: string) => [`nav[aria-label="Módulos de LexIA"] a[href="${href}"]`, 'button[aria-label="Abrir menú"]'];
const navGroup = (label: string, fallbackHref: string) => [
  `nav[aria-label="Módulos de LexIA"] button[aria-controls="nav-grupo-${label}"]`,
  `nav[aria-label="Módulos de LexIA"] a[href="${fallbackHref}"]`,
  'button[aria-label="Abrir menú"]',
];

export const welcomeTour: TourDef = {
  id: WELCOME_ID,
  kind: "welcome",
  steps: [
    {
      id: "saludo",
      title: "Hola, soy Alexia",
      body: "Te muestro la plataforma en pocos pasos. Puedes saltarlo cuando quieras y repetirlo desde Mi perfil.",
    },
    {
      id: "menu",
      title: "Tu menú de trabajo",
      body: "A la izquierda tienes todos los módulos, agrupados por tipo de trabajo. Empieza por Inicio: ahí ves lo que tienes para atender hoy.",
      targets: ['.fixed.lg\\:hidden nav[aria-label="Módulos de LexIA"], aside nav[aria-label="Módulos de LexIA"]', 'button[aria-label="Abrir menú"]'],
    },
    {
      id: "alexia",
      title: "Pregúntame cuando quieras",
      body: "Desde esta barra me escribes un encargo en cualquier pantalla. Respondo con fuentes y me adapto al módulo en el que estás.",
      targets: ['[data-tour="alexia-bar"]', ".alexia-ask-pill", 'button[aria-label="Abrir Alexia"]'],
    },
    {
      id: "busqueda",
      title: "Búsqueda rápida",
      body: "Con ⌘K (o Ctrl+K) encuentras casos, clientes, documentos y cualquier módulo sin salir de donde estás.",
      targets: ['button[aria-label="Buscar en el caso o normativa"]'],
    },
    {
      id: "expedientes",
      title: "Clientes y Casos",
      body: "Registra a tus clientes y abre un caso por expediente. Todo lo que trabajes se puede guardar dentro de su caso.",
      targets: navGroup("expedientes", "/casos"),
    },
    {
      id: "documentos",
      title: "Redactor y Revisor",
      body: "En el Redactor armas escritos desde plantillas; en el Revisor subes un contrato y te marco riesgos y correcciones.",
      targets: navGroup("documentos", "/redactor"),
    },
    {
      id: "equipo",
      title: "Equipo IA",
      body: "Arma agentes que revisan, avisan y proponen acciones. Ellos proponen; tú decides.",
      targets: nav("/equipo-ia"),
    },
    {
      id: "perfil",
      title: "Mi perfil",
      body: "Cambia tu contraseña o correo, activa la verificación en dos pasos y descarga la extensión de Chrome. Cuando quieras, aquí repites este recorrido.",
      targets: ['a[aria-label="Mi perfil"]', 'button[aria-label="Abrir menú"]'],
    },
  ],
};

export const moduleTours: Record<string, TourDef> = {
  inicio: {
    id: "inicio",
    kind: "module",
    steps: [
      { id: "resumen", title: "Tu día en un vistazo", body: "Inicio reúne lo urgente: plazos por vencer, audiencias y propuestas pendientes.", targets: ['nav[aria-label="Accesos principales"]', "#contenido-principal h1"] },
      { id: "accesos", title: "Accesos directos", body: "Desde aquí saltas directo a redactar un escrito, revisar un contrato o buscar jurisprudencia.", targets: ['nav[aria-label="Accesos principales"]'] },
      { id: "alexia", title: "Alexia siempre a mano", body: "Pregúntame por un caso o pídeme un borrador desde la barra de abajo.", targets: [".alexia-ask-pill", 'button[aria-label="Abrir Alexia"]'] },
    ],
  },
  chat: {
    id: "chat",
    kind: "module",
    steps: [
      { id: "encargo", title: "Escríbeme tu encargo", body: "Cuéntame qué necesitas: una consulta, un análisis o un borrador. Mientras más contexto, mejor.", targets: ['textarea[placeholder^="Escribe un encargo"]', 'input[placeholder^="Escribe un encargo"]'] },
      { id: "adjuntar", title: "Adjunta documentos", body: "Sube un contrato o escrito y lo reviso junto con tu pregunta.", targets: ['button[aria-label="Adjuntar archivo"]'] },
      { id: "fuentes", title: "Respuestas con fuentes", body: "Cuando cito normas o jurisprudencia, las ves en el panel de fuentes para verificarlas.", targets: ["#contenido-principal"] },
    ],
  },
  "equipo-ia": {
    id: "equipo-ia",
    kind: "module",
    steps: [
      { id: "agentes", title: "Tus agentes", body: "Aquí están los agentes del estudio y las plantillas para empezar rápido.", targets: ['[role="tablist"][aria-label="Secciones del Equipo IA"]', "#contenido-principal h1"] },
      { id: "crear", title: "Crea un agente", body: "Define su encargo, cómo trabaja y qué puede hacer. También puedes partir de una plantilla.", targets: ['a[href="/equipo-ia/nuevo"]'] },
      { id: "propuestas", title: "Tú decides", body: "Los agentes dejan propuestas. Revísalas y apruébalas o descártalas.", targets: ['[role="tablist"][aria-label="Secciones del Equipo IA"]'] },
    ],
  },
  clientes: {
    id: "clientes",
    kind: "module",
    steps: [
      { id: "nuevo", title: "Registra a tus clientes", body: "Crea un cliente con sus datos de contacto y documentos.", targets: ['#contenido-principal header'] },
      { id: "buscar", title: "Encuéntralos rápido", body: "Busca por nombre, RUC, DNI, contacto o correo.", targets: ['input[aria-label="Buscar cliente"]'] },
      { id: "ficha", title: "Ficha del cliente", body: "Abre un cliente para ver sus casos y todo lo vinculado a él." },
    ],
  },
  casos: {
    id: "casos",
    kind: "module",
    steps: [
      { id: "nuevo", title: "Abre un caso", body: "Cada caso guarda su cliente, la parte que representas, documentos, plazos y escritos.", targets: ["#contenido-principal header"] },
      { id: "buscar", title: "Busca y filtra", body: "Busca por cliente, tag, parte o expediente, y filtra por estado.", targets: ['input[aria-label="Buscar caso"]'] },
      { id: "filtros", title: "Filtra por cliente o parte", body: "Acota la lista por cliente o por la parte representada.", targets: ['select[aria-label="Cliente"]', 'select[aria-label="Estado"]'] },
    ],
  },
  agenda: {
    id: "agenda",
    kind: "module",
    steps: [
      { id: "nuevo", title: "Agenda audiencias y reuniones", body: "Crea eventos y vincúlalos a un expediente.", targets: ["#contenido-principal header"] },
      { id: "vista", title: "Calendario o lista", body: "Cambia entre la vista de calendario y la lista de eventos.", targets: ['[role="group"][aria-label="Tipo de vista"]'] },
      { id: "exportar", title: "Llévatela a tu calendario", body: "Exporta en .ics para Google Calendar u Outlook.", targets: ['button[aria-label="Exportar .ics"]'] },
    ],
  },
  plazos: {
    id: "plazos",
    kind: "module",
    steps: [
      { id: "radar", title: "Radar de plazos", body: "Tus vencimientos ordenados por urgencia, contados en días hábiles del Perú.", targets: ["#contenido-principal header"] },
      { id: "filtros", title: "Filtra lo urgente", body: "Filtra por estado, tipo de plazo, materia o expediente.", targets: ['select[aria-label="Estado"]'] },
      { id: "agregar", title: "Agrega o extrae plazos", body: "Registra un plazo a mano o pega un texto y extraigo las fechas.", targets: ["#contenido-principal"] },
    ],
  },
  reuniones: {
    id: "reuniones",
    kind: "module",
    steps: [
      { id: "notas", title: "Notas y reuniones", body: "Guarda minutas y acuerdos. Te propongo los acuerdos; tú los confirmas.", targets: ["#contenido-principal header"] },
      { id: "extension", title: "Extensión de Chrome", body: "Conecta la extensión para tomar notas de tus reuniones en Meet y Zoom.", targets: ["#contenido-principal header"] },
    ],
  },
  redactor: {
    id: "redactor",
    kind: "module",
    steps: [
      { id: "plantillas", title: "Elige una plantilla", body: "Parte de una plantilla de contrato o escrito y completa los datos.", targets: ['[role="group"][aria-label="Plantillas disponibles"]', "#contenido-principal h1"] },
      { id: "pasos", title: "Avanza paso a paso", body: "Sigue los pasos del redactor: plantilla, datos, revisión y exportación.", targets: ['ol[aria-label="Pasos del redactor"]'] },
      { id: "exportar", title: "Exporta o guarda en el caso", body: "Descarga el escrito en Word o guárdalo dentro de su caso." },
    ],
  },
  revisor: {
    id: "revisor",
    kind: "module",
    steps: [
      { id: "subir", title: "Sube el contrato", body: "Carga un archivo Word, PDF o texto, o prueba con un ejemplo.", targets: ['label[title="Subir archivo"]', "#contenido-principal h1"] },
      { id: "revisar", title: "Revisa el contrato", body: "Pulsa Revisar y te marco riesgos, cláusulas faltantes y correcciones sugeridas.", targets: ['[data-tour="revisor-revisar"], button[title="Revisar contrato"]'] },
      { id: "hallazgos", title: "Documento y hallazgos", body: "Arrastra la barra del medio para dar más espacio al documento o a los hallazgos.", targets: ['[aria-label="Ajustar espacio entre documento y hallazgos"]', "#contenido-principal h1"] },
      { id: "historial", title: "Historial", body: "Vuelve a revisiones anteriores desde el historial.", targets: ['button[aria-label^="Historial de revisiones"]'] },
    ],
  },
  "asistente-documental": {
    id: "asistente-documental",
    kind: "module",
    steps: [
      { id: "modos", title: "Resume, extrae o compara", body: "Elige si quieres resumir y extraer datos de un documento o comparar dos versiones.", targets: ['[role="tablist"][aria-label="Modos del asistente documental"]'] },
      { id: "entrada", title: "Carga el documento", body: "Pega el texto o sube el archivo y obtén un resumen ejecutivo con partes, fechas y montos.", targets: ["#contenido-principal h1"] },
    ],
  },
  jurisprudencia: {
    id: "jurisprudencia",
    kind: "module",
    steps: [
      { id: "buscar", title: "Busca jurisprudencia y normas", body: 'Escribe tu búsqueda. Puedes usar Y, O y NO, y "frases exactas".', targets: ['input[placeholder*="cláusula penal"]', "#contenido-principal h1"] },
      { id: "facetas", title: "Afina los resultados", body: "Filtra por materia, sentido del fallo u otros criterios.", targets: ['aside[aria-label="Facetas de resultados"]'] },
    ],
  },
  biblioteca: {
    id: "biblioteca",
    kind: "module",
    steps: [
      { id: "catalogo", title: "Biblioteca virtual", body: "Consulta tratados, revistas y compendios, con marcadores y notas al margen.", targets: ['input[placeholder^="Buscar título"]', "#contenido-principal h1"] },
      { id: "citas", title: "Citas y referencias", body: "Abre una obra para buscar dentro de ella y exportar la referencia bibliográfica." },
    ],
  },
  cronologia: {
    id: "cronologia",
    kind: "module",
    steps: [
      { id: "hitos", title: "Ordena los hechos", body: "Arma la línea de tiempo del caso con sus hitos y documentos.", targets: ['input[placeholder="Hecho o documento"]', "#contenido-principal h1"] },
      { id: "contradicciones", title: "Detecta contradicciones", body: "Te señalo hechos que no cuadran entre sí para que los revises.", targets: ["#contenido-principal h1"] },
      { id: "exportar", title: "Exporta la cronología", body: "Descárgala en texto para usarla en tus escritos.", targets: ['button[aria-label="Exportar cronología (.txt)"]'] },
    ],
  },
  herramientas: {
    id: "herramientas",
    kind: "module",
    steps: [
      { id: "tabs", title: "Herramientas jurídicas", body: "Diccionario, traductor jurídico, conversor de UIT/URP y dictado por voz.", targets: ['[role="tablist"][aria-label="Herramientas jurídicas"]'] },
      { id: "uso", title: "Úsalas al redactar", body: "Copia el resultado y llévalo a tus escritos." },
    ],
  },
  perfil: {
    id: "perfil",
    kind: "module",
    steps: [
      { id: "datos", title: "Tus datos y tu acceso", body: "Cambia tu nombre, correo y contraseña.", targets: ["#contenido-principal h1"] },
      { id: "seguridad", title: "Verificación en dos pasos", body: "Activa el segundo factor para proteger tu cuenta.", targets: ["#contenido-principal h1"] },
      { id: "recorrido", title: "Repite el recorrido", body: "En Ajustes puedes volver a ver este recorrido o reiniciar los consejos de cada módulo.", targets: ['[data-tour="perfil-recorrido"]'] },
    ],
  },
};

/** Módulo correspondiente a una ruta de la app, o null si no tiene recorrido. */
export function moduleForPath(pathname: string): string | null {
  const segment = pathname.split("?")[0].split("/").filter(Boolean)[0] ?? "";
  return segment in moduleTours ? segment : null;
}

export function getTour(id: string): TourDef | null {
  if (id === WELCOME_ID) return welcomeTour;
  return moduleTours[id] ?? null;
}

export const MODULE_IDS = Object.keys(moduleTours);
export const TOUR_IDS = [WELCOME_ID, ...MODULE_IDS];

/**
 * Deja solo los pasos cuyo objetivo existe y es visible.
 * `isVisible` recibe los selectores del paso. Los pasos sin objetivo siempre quedan.
 * Si ningún paso con objetivo queda visible, devuelve los pasos sin objetivo o, si no hay,
 * el primer paso convertido en globo centrado.
 */
export function resolveSteps(steps: TourStep[], isVisible: (selectors: string[]) => boolean): TourStep[] {
  const kept = steps.filter((step) => !step.targets?.length || isVisible(step.targets));
  if (kept.some((step) => step.targets?.length)) return kept;
  if (kept.length) return kept;
  const first = steps[0];
  return first ? [{ ...first, targets: undefined }] : [];
}

export function progressLabel(index: number, total: number): string {
  return `${index + 1} de ${total}`;
}

// ─── Estado persistido ─────────────────────────────────────────────────────

export type TourStatus = "completed" | "skipped";
export type TourState = {
  welcome?: TourStatus;
  modules: Record<string, TourStatus>;
};

export function emptyTourState(): TourState {
  return { modules: {} };
}

function isStatus(value: unknown): value is TourStatus {
  return value === "completed" || value === "skipped";
}

/** Normaliza lo que venga de la base (o de cualquier origen) a un estado válido. */
export function normalizeTourState(raw: unknown): TourState {
  const state = emptyTourState();
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return state;
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return state;
  const obj = value as Record<string, unknown>;
  if (isStatus(obj.welcome)) state.welcome = obj.welcome;
  if (obj.modules && typeof obj.modules === "object" && !Array.isArray(obj.modules)) {
    for (const [id, status] of Object.entries(obj.modules as Record<string, unknown>)) {
      if (id in moduleTours && isStatus(status)) state.modules[id] = status;
    }
  }
  return state;
}

export type TourAction =
  | { type: "mark"; tour: string; status: TourStatus }
  | { type: "reset"; scope: "welcome" | "modules" | "all" };

/** Valida el cuerpo de la petición. Devuelve la acción o un mensaje de error. */
export function parseTourAction(body: Record<string, unknown>): TourAction | { error: string } {
  if ("reset" in body) {
    const scope = body.reset;
    if (scope === "welcome" || scope === "modules" || scope === "all") return { type: "reset", scope };
    return { error: "Reinicio no válido." };
  }
  const tour = body.tour;
  const status = body.status;
  if (typeof tour !== "string" || !TOUR_IDS.includes(tour)) return { error: "Recorrido no válido." };
  if (!isStatus(status)) return { error: "Estado no válido." };
  return { type: "mark", tour, status };
}

/** Aplica una acción sin mutar el estado anterior. */
export function applyTourAction(state: TourState, action: TourAction): TourState {
  const next: TourState = { ...state, modules: { ...state.modules } };
  if (action.type === "reset") {
    if (action.scope === "welcome" || action.scope === "all") delete next.welcome;
    if (action.scope === "modules" || action.scope === "all") next.modules = {};
    return next;
  }
  if (action.tour === WELCOME_ID) next.welcome = action.status;
  else next.modules[action.tour] = action.status;
  return next;
}

/**
 * Decide qué recorrido abrir automáticamente.
 * La bienvenida tiene prioridad; los módulos esperan a que la bienvenida esté vista.
 */
export function autoTourFor(state: TourState, pathname: string): string | null {
  if (!state.welcome) return WELCOME_ID;
  const mod = moduleForPath(pathname);
  if (mod && !state.modules[mod]) return mod;
  return null;
}

export type NavItem = { label: string; href: string; description: string; icon: IconName };
export type NavGroup = { title: string; items: NavItem[] };
export type IconName =
  | "sparkles"
  | "scale"
  | "book"
  | "folder"
  | "clock"
  | "calendar"
  | "mic"
  | "file-check"
  | "pen"
  | "files"
  | "bot"
  | "chrome"
  | "shield"
  | "library";

/** Mega menú «Funcionalidades»: solo módulos activos (ver src/lib/features.ts). */
export const FEATURE_MENU: NavGroup[] = [
  {
    title: "Investigar",
    items: [
      { label: "Alexia", href: "/alexia", description: "Asistente jurídica con citas al pasaje exacto.", icon: "sparkles" },
      { label: "Jurisprudencia y normas", href: "/funcionalidades/jurisprudencia-y-normas", description: "Búsqueda con filtros, analytics y biblioteca.", icon: "scale" },
      { label: "Fuentes jurídicas", href: "/fuentes-juridicas", description: "Directorio de 2,295 entidades de referencia.", icon: "library" },
    ],
  },
  {
    title: "Trabajar el expediente",
    items: [
      { label: "Expedientes y plazos", href: "/funcionalidades/expedientes-y-plazos", description: "Casos, clientes, agenda y radar de plazos.", icon: "clock" },
      { label: "Asistente documental", href: "/funcionalidades/asistente-documental", description: "Resúmenes y comparación de versiones.", icon: "files" },
      { label: "Notas y reuniones", href: "/funcionalidades/expedientes-y-plazos#reuniones", description: "Actas y acuerdos vinculados al caso.", icon: "mic" },
    ],
  },
  {
    title: "Documentos y equipo",
    items: [
      { label: "Revisor de contratos", href: "/funcionalidades/revisor-de-contratos", description: "Hallazgos por riesgo y redline.", icon: "file-check" },
      { label: "Redactor", href: "/funcionalidades/redactor", description: "Plantillas peruanas y exportación .docx.", icon: "pen" },
      { label: "Equipo IA", href: "/alexia#equipo-ia", description: "Crea agentes jurídicos en 7 pasos.", icon: "bot" },
      { label: "Extensión de Chrome", href: "/alexia#extension", description: "Alexia en el panel lateral del navegador.", icon: "chrome" },
    ],
  },
];

export const MAIN_NAV = [
  { label: "Alexia", href: "/alexia" },
  { label: "Fuentes jurídicas", href: "/fuentes-juridicas" },
  { label: "Seguridad", href: "/seguridad" },
  { label: "Blog", href: "/blog" },
] as const;

export const FOOTER_COLUMNS = [
  {
    title: "Producto",
    links: [
      { label: "Funcionalidades", href: "/funcionalidades" },
      { label: "Alexia", href: "/alexia" },
      { label: "Revisor de contratos", href: "/funcionalidades/revisor-de-contratos" },
      { label: "Jurisprudencia y normas", href: "/funcionalidades/jurisprudencia-y-normas" },
      { label: "Redactor", href: "/funcionalidades/redactor" },
      { label: "Asistente documental", href: "/funcionalidades/asistente-documental" },
      { label: "Expedientes y plazos", href: "/funcionalidades/expedientes-y-plazos" },
    ],
  },
  {
    title: "Recursos",
    links: [
      { label: "Fuentes jurídicas", href: "/fuentes-juridicas" },
      { label: "Seguridad", href: "/seguridad" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Empresa",
    links: [
      { label: "Solicitar demostración", href: "/demo" },
      { label: "Ingresar", href: "/login" },
      { label: "Política de privacidad", href: "/privacidad" },
    ],
  },
] as const;

export type RoleId = "admin" | "socio" | "abogado" | "practicante";

export type Session = {
  id?: string;
  email: string;
  name: string;
  role: RoleId;
  roleLabel: string;
  firm: string;
};

export const SESSION_KEY = "lexia.session";
export const LEGACY_SESSION_KEY = "glosa.session";
export const SESSION_COOKIE = "lexia_session";

export const ROLE_LABELS: Record<RoleId, string> = {
  admin: "Administrador",
  socio: "Socio",
  abogado: "Abogado",
  practicante: "Practicante",
};

export const demoProfiles: Session[] = [
  {
    email: "elena.vargas@estudio.pe",
    name: "Elena Vargas",
    role: "socio",
    roleLabel: "Socio",
    firm: "Vargas & Asociados",
  },
  {
    email: "mateo.rios@estudio.pe",
    name: "Mateo Ríos",
    role: "abogado",
    roleLabel: "Abogado",
    firm: "Vargas & Asociados",
  },
  {
    email: "lucia.paredes@estudio.pe",
    name: "Lucía Paredes",
    role: "practicante",
    roleLabel: "Practicante",
    firm: "Vargas & Asociados",
  },
];

const ALL_PATHS = [
  "/",
  "/inicio",
  "/clientes",
  "/casos",
  "/chat",
  "/reuniones",
  "/plazos",
  "/redactor",
  "/revisor",
  "/jurisprudencia",
  "/fuentes",
  "/cronologia",
  "/asistente-documental",
  "/biblioteca",
  "/analytics",
  "/herramientas",
  "/agenda",
  "/equipo-ia",
];

export const roleAccess: Record<RoleId, string[]> = {
  admin: ALL_PATHS,
  socio: ALL_PATHS,
  abogado: ALL_PATHS,
  practicante: [
    "/",
    "/inicio",
    "/clientes",
    "/casos",
    "/chat",
    "/reuniones",
    "/plazos",
    "/cronologia",
    "/jurisprudencia",
    "/fuentes",
    "/asistente-documental",
    "/biblioteca",
    "/analytics",
    "/herramientas",
    "/agenda",
    "/equipo-ia",
  ],
};

export function canAccess(role: RoleId, path: string) {
  return roleAccess[role].some((allowed) => path === allowed || path.startsWith(`${allowed}/`));
}

export function canManageUsers(role: RoleId) {
  return role === "admin" || role === "socio";
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(SESSION_KEY) ?? localStorage.getItem(LEGACY_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function writeSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_SESSION_KEY);
}

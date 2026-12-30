export type RoleId = "admin" | "socio" | "abogado" | "practicante";

export type Session = {
  id: string;
  firmId: string;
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
  "/identidad",
  "/perfil",
];

export const roleAccess: Record<RoleId, string[]> = {
  admin: [...ALL_PATHS, "/usuarios"],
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
    "/identidad",
    "/perfil",
  ],
};

export function canAccess(role: RoleId, path: string) {
  return roleAccess[role].some((allowed) => path === allowed || path.startsWith(`${allowed}/`));
}

/** Admin o socio: configuran agentes y ven los registros de todo el estudio. */
export function canManageUsers(role: RoleId) {
  return role === "admin" || role === "socio";
}

/** Solo un administrador puede crear usuarios (y por tanto otros administradores). */
export function canCreateUsers(role: RoleId) {
  return role === "admin";
}

/** Ejecutar agentes, decidir propuestas y usar el Revisor: todos menos el practicante. */
export function canOperateAgents(role: RoleId) {
  return role !== "practicante";
}

/**
 * Identidad del estudio, hojas membretadas y plantillas: las editan el
 * administrador y el socio (los mismos perfiles gestores de canManageUsers);
 * el resto de perfiles las ve y las usa al redactar.
 */
export function canManageBranding(role: RoleId) {
  return role === "admin" || role === "socio";
}

export const MIN_PASSWORD_LENGTH = 10;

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

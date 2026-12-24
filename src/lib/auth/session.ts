export type RoleId = "socia" | "asociado" | "litigante";

export type Session = {
  email: string;
  name: string;
  role: RoleId;
  roleLabel: string;
  firm: string;
};

export const SESSION_KEY = "lexia.session";
export const LEGACY_SESSION_KEY = "glosa.session";
export const SESSION_COOKIE = "lexia_session";

export const demoProfiles: Session[] = [
  {
    email: "elena.vargas@estudio.pe",
    name: "Elena Vargas",
    role: "socia",
    roleLabel: "Socia Senior",
    firm: "Vargas & Asociados",
  },
  {
    email: "mateo.rios@estudio.pe",
    name: "Mateo Ríos",
    role: "asociado",
    roleLabel: "Asociado Corporativo",
    firm: "Vargas & Asociados",
  },
  {
    email: "lucia.paredes@estudio.pe",
    name: "Lucía Paredes",
    role: "litigante",
    roleLabel: "Litigante",
    firm: "Vargas & Asociados",
  },
];

export const roleAccess: Record<RoleId, string[]> = {
  socia: ["/", "/inicio", "/casos", "/chat", "/reuniones", "/plazos", "/redactor", "/revisor", "/jurisprudencia", "/fuentes", "/cronologia", "/asistente-documental", "/biblioteca", "/analytics", "/herramientas", "/agenda"],
  asociado: ["/", "/inicio", "/casos", "/chat", "/reuniones", "/plazos", "/redactor", "/revisor", "/jurisprudencia", "/fuentes", "/asistente-documental", "/biblioteca", "/analytics", "/herramientas", "/agenda"],
  litigante: ["/", "/inicio", "/casos", "/chat", "/reuniones", "/plazos", "/cronologia", "/jurisprudencia", "/fuentes", "/asistente-documental", "/biblioteca", "/analytics", "/herramientas", "/agenda"],
};

export function canAccess(role: RoleId, path: string) {
  return roleAccess[role].some((allowed) => path === allowed || path.startsWith(`${allowed}/`));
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
  document.cookie = `${SESSION_COOKIE}=1; path=/; SameSite=Lax`;
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_SESSION_KEY);
  document.cookie = `${SESSION_COOKIE}=; path=/; Max-Age=0; SameSite=Lax`;
}

/**
 * Reglas HTTP de SEO consumidas por next.config.ts (sin alias «@/» a propósito).
 * - X-Robots-Tag: noindex, nofollow en la app privada, /login y /api.
 * - 301 de www.glosa.inoo.pe al dominio canónico, conservando ruta y query.
 */

export const PRIVATE_ROUTES = [
  "/login",
  "/inicio",
  "/chat",
  "/revisor",
  "/redactor",
  "/fuentes",
  "/casos",
  "/clientes",
  "/agenda",
  "/plazos",
  "/equipo-ia",
  "/reuniones",
  "/asistente-documental",
  "/biblioteca",
  "/analytics",
  "/herramientas",
  "/cronologia",
  "/jurisprudencia",
  "/due-diligence",
  "/playbook",
  "/horas",
  "/usuarios",
  "/perfil",
  "/identidad",
] as const;

export const NOINDEX_HEADER = { key: "X-Robots-Tag", value: "noindex, nofollow" } as const;

export function robotsHeaderRules() {
  const sources = [...PRIVATE_ROUTES.flatMap((route) => [route, `${route}/:path*`]), "/api/:path*"];
  return sources.map((source) => ({ source, headers: [{ ...NOINDEX_HEADER }] }));
}

export const WWW_HOST = "www.glosa.inoo.pe";
export const CANONICAL_ORIGIN = (
  process.env.SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://glosa.inoo.pe"
).replace(/\/+$/, "");

export function wwwRedirectRules() {
  return [
    {
      source: "/:path*",
      has: [{ type: "host" as const, value: WWW_HOST }],
      destination: `${CANONICAL_ORIGIN}/:path*`,
      statusCode: 301 as const,
    },
  ];
}

export function isPrivatePath(pathname: string) {
  if (pathname === "/api" || pathname.startsWith("/api/")) return true;
  return PRIVATE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

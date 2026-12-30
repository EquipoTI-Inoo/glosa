import type { NextConfig } from "next";

/**
 * Reglas HTTP públicas, copiadas de src/lib/seo/http-rules.ts.
 * Se definen aquí (sin import relativo) porque el cargador ESM de Node 22 en
 * Hostinger no resuelve "./src/lib/seo/http-rules" al leer next.config.ts
 * (ERR_MODULE_NOT_FOUND). Mantener ambas copias equivalentes.
 * - X-Robots-Tag: noindex, nofollow en la app privada, /login y /api.
 * - 301 de www.glosa.inoo.pe al dominio canónico, conservando ruta y query.
 */

const PRIVATE_ROUTES = [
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

const NOINDEX_HEADER = { key: "X-Robots-Tag", value: "noindex, nofollow" } as const;

function robotsHeaderRules() {
  const sources = [...PRIVATE_ROUTES.flatMap((route) => [route, `${route}/:path*`]), "/api/:path*"];
  return sources.map((source) => ({ source, headers: [{ ...NOINDEX_HEADER }] }));
}

const WWW_HOST = "www.glosa.inoo.pe";
const CANONICAL_ORIGIN = (
  process.env.SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://glosa.inoo.pe"
).replace(/\/+$/, "");

function wwwRedirectRules() {
  return [
    {
      source: "/:path*",
      has: [{ type: "host" as const, value: WWW_HOST }],
      destination: `${CANONICAL_ORIGIN}/:path*`,
      statusCode: 301 as const,
    },
  ];
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["unpdf", "mammoth", "docx", "pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return robotsHeaderRules();
  },
  async redirects() {
    return wwwRedirectRules();
  },
};

export default nextConfig;

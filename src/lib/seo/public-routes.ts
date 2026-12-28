import { POSTS } from "@/lib/blog/posts";
import { absoluteUrl } from "@/lib/seo/site";

/** Fecha de la última revisión del contenido de las landings (no new Date(): el sitemap se prerenderiza). */
export const SITE_CONTENT_UPDATED = "2026-12-28";

/** Rutas públicas indexables (canónicas, 200, sin barra final). */
export const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/funcionalidades", priority: 0.9, changeFrequency: "weekly" },
  { path: "/alexia", priority: 0.9, changeFrequency: "weekly" },
  { path: "/fuentes-juridicas", priority: 0.8, changeFrequency: "weekly" },
  { path: "/seguridad", priority: 0.8, changeFrequency: "monthly" },
  { path: "/demo", priority: 0.8, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.8, changeFrequency: "weekly" },
  { path: "/funcionalidades/revisor-de-contratos", priority: 0.8, changeFrequency: "monthly" },
  { path: "/funcionalidades/jurisprudencia-y-normas", priority: 0.7, changeFrequency: "monthly" },
  { path: "/funcionalidades/redactor", priority: 0.7, changeFrequency: "monthly" },
  { path: "/funcionalidades/asistente-documental", priority: 0.7, changeFrequency: "monthly" },
  { path: "/funcionalidades/expedientes-y-plazos", priority: 0.7, changeFrequency: "monthly" },
  { path: "/privacidad", priority: 0.3, changeFrequency: "yearly" },
];

export function sitemapEntries() {
  return [
    ...PUBLIC_PAGES.map((p) => ({
      url: absoluteUrl(p.path),
      lastModified: new Date(`${SITE_CONTENT_UPDATED}T00:00:00-05:00`),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...POSTS.map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: new Date(`${p.updatedAt ?? p.publishedAt}T00:00:00-05:00`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

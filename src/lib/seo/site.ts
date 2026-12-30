import type { Metadata } from "next";
import { brandAsset } from "@/lib/brand-assets";

/** URL canónica del sitio, sin barra final. Todo lo absoluto (canonical, OG, JSON-LD, sitemap) sale de aquí. */
export const SITE_URL = (
  process.env.SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://glosa.inoo.pe"
).replace(/\/+$/, "");

export const SITE_NAME = "LexIA";
export const SITE_LOCALE = "es_PE";
export const SITE_LANG = "es-PE";
export const DEFAULT_OG = brandAsset("/og/lexia-og.jpg");
export const DEFAULT_OG_ALT = "LexIA · Inteligencia jurídica con fuentes verificables";

/** Definición estable de la entidad (home, /alexia, schema y llms.txt). */
export const ENTITY_DEFINITION =
  "LexIA es una plataforma de inteligencia jurídica para estudios corporativos en Perú. Permite analizar contratos, contrastar normativa y trabajar expedientes junto a Alexia, su asistente jurídica. Cada observación enlaza al pasaje exacto del documento o de la fuente citada, y ninguna modificación se incorpora sin la aprobación del abogado.";

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) return path;
  if (!path || path === "/") return `${SITE_URL}/`;
  const clean = (path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "");
  return `${SITE_URL}${clean}`;
}

export type PageMetaInput = {
  title: string;
  description: string;
  path: string;
  ogImage?: string;
  ogAlt?: string;
  type?: "website" | "article";
  noindex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
};

export function pageMetadata(p: PageMetaInput): Metadata {
  const url = absoluteUrl(p.path);
  const image = absoluteUrl(p.ogImage ?? DEFAULT_OG);
  const alt = p.ogAlt ?? DEFAULT_OG_ALT;
  const openGraph: NonNullable<Metadata["openGraph"]> =
    p.type === "article"
      ? {
          type: "article",
          locale: SITE_LOCALE,
          siteName: SITE_NAME,
          url,
          title: p.title,
          description: p.description,
          images: [{ url: image, width: 1200, height: 630, alt }],
          publishedTime: p.publishedTime,
          modifiedTime: p.modifiedTime,
          authors: ["Equipo LexIA"],
        }
      : {
          type: "website",
          locale: SITE_LOCALE,
          siteName: SITE_NAME,
          url,
          title: p.title,
          description: p.description,
          images: [{ url: image, width: 1200, height: 630, alt }],
        };
  return {
    title: { absolute: p.title },
    description: p.description,
    alternates: { canonical: url },
    robots: p.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph,
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [{ url: image, alt }] },
  };
}

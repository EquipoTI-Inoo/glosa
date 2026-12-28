import type { Faq } from "@/lib/seo/jsonld";

export type BlogCategory = "IA jurídica" | "Fuentes y citas" | "Contratos" | "Seguridad y datos" | "Jurisprudencia" | "Redacción";

export type BlogPost = {
  slug: string;
  /** H1 visible. */
  title: string;
  /** <title> SEO (≤ 60 caracteres, con « | LexIA»). */
  seoTitle: string;
  /** Título corto para tarjetas y footer. */
  shortTitle: string;
  description: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  keyword: string;
  cover: string;
  coverAlt: string;
  publishedAt: string;
  updatedAt: string;
  /** Párrafo(s) de introducción antes de la respuesta rápida. */
  intro: string;
  /** Respuesta rápida, 40–60 palabras. */
  quickAnswer: string;
  /** Cuerpo en Markdown (## para H2, que alimentan el índice). */
  body: string;
  faq: Faq[];
  related: string[];
  draft?: boolean;
};

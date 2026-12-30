import { brandAsset } from "@/lib/brand-assets";
import { absoluteUrl, ENTITY_DEFINITION, SITE_LANG, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export type Faq = { q: string; a: string };
export type Crumb = { name: string; path: string };
type Json = Record<string, unknown>;

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SOFTWARE_ID = `${SITE_URL}/#software`;

export function organizationLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    alternateName: ["LexIA Perú", "LexIA inteligencia jurídica"],
    url: `${SITE_URL}/`,
    logo: { "@type": "ImageObject", url: absoluteUrl(brandAsset("/brand/lexia-logo-oscuro.svg")) },
    description:
      "Plataforma de inteligencia jurídica para estudios corporativos en Perú, con la asistente jurídica Alexia y fuentes verificables.",
    areaServed: { "@type": "Country", name: "Perú" },
  };
}

export function websiteLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    inLanguage: SITE_LANG,
    publisher: { "@id": ORG_ID },
  };
}

export function softwareLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": SOFTWARE_ID,
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Software jurídico con inteligencia artificial",
    operatingSystem: "Web",
    inLanguage: SITE_LANG,
    url: `${SITE_URL}/`,
    description: ENTITY_DEFINITION,
    featureList: [
      "Alexia, asistente jurídica con citas enlazadas al pasaje exacto",
      "Revisor de contratos con redline y exportación a Word",
      "Jurisprudencia, normas y biblioteca virtual",
      "Redactor con plantillas peruanas",
      "Asistente documental: resúmenes y comparación de versiones",
      "Expedientes, clientes, agenda, reuniones y radar de plazos",
      "Equipo IA: agentes jurídicos creados en 7 pasos",
      "Cronología del caso",
    ],
    publisher: { "@id": ORG_ID },
  };
}

export function faqLd(faqs: readonly Faq[], path: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${absoluteUrl(path)}#faq`,
    inLanguage: SITE_LANG,
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function breadcrumbLd(crumbs: readonly Crumb[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function blogPostingLd(p: {
  slug: string;
  title: string;
  description: string;
  image: string;
  publishedAt: string;
  updatedAt: string;
  keywords?: readonly string[];
}): Json {
  const url = absoluteUrl(`/blog/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: p.title,
    description: p.description,
    image: [absoluteUrl(p.image)],
    datePublished: p.publishedAt,
    dateModified: p.updatedAt,
    inLanguage: SITE_LANG,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { "@type": "Organization", "@id": ORG_ID, name: "Equipo LexIA", url: `${SITE_URL}/` },
    publisher: { "@id": ORG_ID },
    about: { "@id": SOFTWARE_ID },
    ...(p.keywords?.length ? { keywords: p.keywords.join(", ") } : {}),
  };
}

export function blogLd(posts: readonly { slug: string; title: string; publishedAt: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${absoluteUrl("/blog")}#blog`,
    name: "Blog de LexIA",
    inLanguage: SITE_LANG,
    publisher: { "@id": ORG_ID },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: absoluteUrl(`/blog/${p.slug}`),
      datePublished: p.publishedAt,
    })),
  };
}

/** Serializa JSON-LD sin permitir cierre de <script>. */
export function serializeLd(data: Json | Json[]) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

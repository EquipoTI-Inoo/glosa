import { POSTS } from "@/lib/blog/posts";
import { brand } from "@/lib/brand";
import { DIRECTORY_COUNT_LABEL, MODULES } from "@/lib/public/content";
import { FEATURE_PAGES } from "@/lib/public/features";
import { ENTITY_DEFINITION, SITE_URL } from "@/lib/seo/site";

/** Contenido de /llms.txt (GEO): entidad, módulos, cobertura prudente y artículos. */
export function buildLlmsTxt(base = SITE_URL) {
  const url = (p: string) => (p === "/" ? `${base}/` : `${base}${p}`);
  const lines = [
    "# LexIA",
    "",
    `> ${ENTITY_DEFINITION}`,
    "",
    "Datos clave:",
    "- Nombre: LexIA (plataforma). Asistente: Alexia.",
    `- Descriptor: ${brand.tagline}.`,
    "- Público: estudios jurídicos corporativos, litigios y arbitraje, gerencias legales in-house y abogados independientes, principalmente en Perú.",
    `- Sitio oficial: ${url("/")}`,
    `- Aviso: ${brand.disclaimer}`,
    "- LexIA no es Lexia Learning ni otros productos homónimos de IA legal.",
    "",
    "## Módulos",
    ...MODULES.map((m) => `- ${m}`),
    "",
    "## Cobertura peruana (redacción prudente)",
    `- Directorio de referencia con ${DIRECTORY_COUNT_LABEL} entidades peruanas (Poder Judicial, Tribunal Constitucional, SUNAT, INDECOPI, OSCE, SMV, entre otras). Es un catálogo de nombres para orientar búsquedas; no implica integración con sus sistemas.`,
    "- El corpus de jurisprudencia y normas del MVP es de demostración: toda cita debe contrastarse en la fuente oficial (SPIJ, Congreso, Poder Judicial, Tribunal Constitucional, gob.pe).",
    "- Plantillas, plazos y referencias pensadas para el ordenamiento peruano; tratamiento de datos orientado a la Ley N.º 29733.",
    "",
    "## Producto",
    `- [Inicio](${url("/")}): qué es LexIA y cómo funciona.`,
    `- [Funcionalidades](${url("/funcionalidades")}): módulos de la plataforma.`,
    ...FEATURE_PAGES.map((p) => `- [${p.crumb}](${url(p.path)}): ${p.description}`),
    `- [Alexia](${url("/alexia")}): la asistente jurídica de LexIA, Equipo IA (agentes en 7 pasos) y extensión de Chrome.`,
    "",
    "## Confianza",
    `- [Fuentes jurídicas](${url("/fuentes-juridicas")}): trazabilidad de cada cita y directorio de entidades.`,
    `- [Seguridad y Ley N.º 29733](${url("/seguridad")})`,
    `- [Política de privacidad](${url("/privacidad")})`,
    "",
    "## Contacto",
    `- [Solicitar demostración](${url("/demo")})`,
    "",
    "## Blog",
    `- [Blog de LexIA](${url("/blog")})`,
    ...POSTS.map((p) => `- [${p.title}](${url(`/blog/${p.slug}`)}): ${p.description}`),
    "",
  ];
  return lines.join("\n");
}

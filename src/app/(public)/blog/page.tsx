import Link from "next/link";
import { BlogCard } from "@/components/public/BlogCard";
import { BlogFilters } from "@/components/public/BlogFilters";
import { JsonLd } from "@/components/public/JsonLd";
import { Container, CtaFinal, PageHero } from "@/components/public/blocks";
import { CATEGORIES, POSTS } from "@/lib/blog/posts";
import { blogLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/blog";

export const metadata = pageMetadata({
  title: "Blog de IA jurídica para estudios en Perú | LexIA",
  description:
    "Guías prácticas sobre inteligencia artificial jurídica en Perú: verificación de citas, revisión de contratos, redacción de escritos y Ley 29733.",
  path: PATH,
});

const TOPICS = [
  { name: "IA jurídica", text: "Qué es, cómo evaluarla y cómo incorporarla al estudio." },
  { name: "Contratos", text: "Revisión, redline y control de cambios con IA." },
  { name: "Fuentes y citas", text: "Verificación de citas y búsqueda de jurisprudencia." },
  { name: "Seguridad y datos", text: "Ley N.º 29733, secreto profesional y proveedores." },
];

export default function BlogIndexPage() {
  const [featured, ...rest] = POSTS;
  const tags = Array.from(new Set(POSTS.flatMap((p) => p.tags)));
  return (
    <>
      <PageHero
        eyebrow="Blog"
        crumbs={[{ name: "Blog", path: PATH }]}
        title={
          <>
            Blog de LexIA: <span className="v6-grad">inteligencia artificial jurídica</span> en Perú
          </>
        }
        lead={
          <p>
            Guías prácticas del Equipo LexIA para abogados y estudios en Perú: cómo evaluar una herramienta de IA jurídica, verificar sus citas,
            revisar contratos, buscar jurisprudencia, redactar escritos con revisión del abogado y cumplir la Ley N.º 29733 al trabajar con datos
            de clientes.
          </p>
        }
      />

      <section className="pub-bg py-14 lg:py-16">
        <Container>
          <h2 className="pub-h2 !text-[clamp(24px,3vw,32px)]">Guías destacadas</h2>
          <div className="mt-6">
            <BlogCard post={featured} headingLevel="h3" featured />
          </div>
        </Container>
      </section>

      <section className="pub-bg pb-16 lg:pb-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4 border-t pub-line pt-12">
            <h2 className="pub-h2 !text-[clamp(24px,3vw,32px)]">Todos los artículos</h2>
          </div>
          <div className="mt-5">
            <BlogFilters targetId="blog-lista" categories={CATEGORIES} tags={tags} />
          </div>
          <ul id="blog-lista" className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[featured, ...rest].map((post) => (
              <li key={post.slug} data-post data-category={post.category} data-tags={post.tags.join("|")}>
                <BlogCard post={post} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="pub-lav py-16">
        <Container>
          <h2 className="pub-h2 !text-[clamp(24px,3vw,32px)]">Temas</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOPICS.map((t) => {
              const first = POSTS.find((p) => p.category === t.name);
              return (
                <li key={t.name} className="pub-card p-5">
                  <h3 className="font-display text-[17px] font-extrabold">{t.name}</h3>
                  <p className="mt-1.5 text-[14px] leading-[1.6] pub-ink-2">{t.text}</p>
                  {first && (
                    <Link href={`/blog/${first.slug}`} className="mt-3 inline-block text-[14px] font-semibold pub-accent">
                      Leer: {first.shortTitle}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <CtaFinal />
      <JsonLd data={blogLd(POSTS)} />
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Info, Plus, Zap } from "lucide-react";
import { BlogCard } from "@/components/public/BlogCard";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { Markdown } from "@/components/public/Markdown";
import { Container, CtaFinal } from "@/components/public/blocks";
import { formatDate, getPost, ogImageFor, POSTS, readingMinutes, relatedPosts, tableOfContents } from "@/lib/blog/posts";
import { blogPostingLd, faqLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/site";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Artículo no encontrado | LexIA", robots: { index: false, follow: false } };
  return pageMetadata({
    title: post.seoTitle,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    ogImage: ogImageFor(post.slug),
    ogAlt: post.title,
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
  });
}

const EXPLORE = [
  { href: "/funcionalidades", label: "Funcionalidades de LexIA", text: "Todos los módulos de la plataforma." },
  { href: "/fuentes-juridicas", label: "Fuentes jurídicas verificables", text: "Cómo trazamos cada cita y el directorio de entidades." },
  { href: "/seguridad", label: "Seguridad y Ley N.º 29733", text: "Acceso, separación por estudio y reserva profesional." },
  { href: "/demo", label: "Solicitar una demostración", text: "Míralo con tu equipo y documentos de ejemplo." },
];

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const toc = tableOfContents(post);
  const related = relatedPosts(post);
  const path = `/blog/${post.slug}`;
  // CTA intermedio discreto: después de la mitad de los H2.
  const parts = post.body.split(/\n(?=## )/);
  const mid = Math.ceil(parts.length / 2);
  const first = parts.slice(0, mid).join("\n");
  const second = parts.slice(mid).join("\n");

  return (
    <>
      <section className="relative overflow-hidden bg-[#120E1B] pb-12 pt-[108px] text-white lg:pt-[128px]">
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#6D3BE6]/25 blur-[110px]" />
        <Container className="relative max-w-[1000px]">
          <Breadcrumbs items={[{ name: "Blog", path: "/blog" }, { name: post.shortTitle, path }]} />
          <p className="mt-6 inline-flex rounded-[8px] bg-white/10 px-2.5 py-1 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-[#E3C3F6]">
            {post.category}
          </p>
          <h1 className="mt-4 font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-[44px] lg:text-[50px]">{post.title}</h1>
          <p className="mt-5 text-[14.5px] text-white/75">
            Por <span className="font-semibold text-white">Equipo LexIA</span> · Publicado el{" "}
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time> · Actualizado el{" "}
            <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time> · {readingMinutes(post)} min de lectura
          </p>
        </Container>
      </section>

      <div className="pub-bg">
        <Container className="max-w-[1000px]">
          <div className="relative -mt-2 aspect-[1200/630] w-full overflow-hidden rounded-[22px] translate-y-6">
            <Image src={post.cover} alt={post.coverAlt} fill priority sizes="(min-width: 1040px) 1000px, 100vw" className="object-cover" />
          </div>
        </Container>
      </div>

      <article className="pub-bg pb-16 pt-16">
        <Container className="grid max-w-[1180px] gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Índice de contenidos">
            <nav className="pub-card p-4">
              <p className="font-display text-[12px] font-bold uppercase tracking-[0.14em] pub-ink-3">Índice</p>
              <ol className="mt-3 space-y-1.5 text-[14px] leading-[1.45]">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className="block rounded-[8px] px-2 py-1 pub-ink-2 hover:bg-[var(--p-lav)] hover:text-[var(--p-ink)]">
                      {item.text}
                    </a>
                  </li>
                ))}
                <li>
                  <a href="#preguntas-frecuentes" className="block rounded-[8px] px-2 py-1 pub-ink-2 hover:bg-[var(--p-lav)]">
                    Preguntas frecuentes
                  </a>
                </li>
              </ol>
            </nav>
          </aside>

          <div className="min-w-0 max-w-[740px]">
            <p className="text-[18px] leading-[1.75] pub-ink">{post.intro}</p>

            <div className="mt-8 rounded-[18px] border border-[#B98AF0]/40 bg-[var(--p-lav)] p-5 sm:p-6">
              <p className="flex items-center gap-2 font-display text-[13px] font-bold uppercase tracking-[0.12em] pub-accent">
                <Zap size={15} aria-hidden="true" /> Respuesta rápida
              </p>
              <p className="mt-2 text-[17px] leading-[1.7] pub-ink">{post.quickAnswer}</p>
            </div>

            <div className="pub-prose mt-4">
              <Markdown source={first} />
            </div>

            <aside className="my-10 flex flex-col gap-4 rounded-[18px] border pub-line bg-[var(--p-card)] p-5 sm:flex-row sm:items-center sm:justify-between" aria-label="Demostración">
              <p className="text-[15px] leading-[1.6] pub-ink-2">
                <strong className="pub-ink">¿Quieres verlo en tu estudio?</strong> Te mostramos este flujo en LexIA con documentos de ejemplo.
              </p>
              <Link href="/demo" className="v6-btn-violet shrink-0">Solicitar demostración</Link>
            </aside>

            <div className="pub-prose">
              <Markdown source={second} />
            </div>

            <section id="preguntas-frecuentes" className="mt-14 scroll-mt-28">
              <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Preguntas frecuentes</h2>
              <div className="mt-5 space-y-3">
                {post.faq.map((f, i) => (
                  <details key={f.q} className="pub-faq pub-card px-5 py-1" open={i === 0}>
                    <summary className="flex items-start justify-between gap-4 py-4">
                      <h3 className="font-display text-[16.5px] font-bold leading-snug">{f.q}</h3>
                      <span className="pub-faq-icon mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[8px] pub-chip">
                        <Plus size={15} aria-hidden="true" />
                      </span>
                    </summary>
                    <p className="pb-5 text-[15px] leading-[1.7] pub-ink-2">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="mt-14" aria-labelledby="sigue-explorando">
              <h2 id="sigue-explorando" className="font-display text-[22px] font-extrabold tracking-[-0.03em]">Sigue explorando LexIA</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {EXPLORE.map((e) => (
                  <li key={e.href}>
                    <Link href={e.href} className="group pub-card flex h-full items-start justify-between gap-3 p-4 hover:bg-[var(--p-lav)]">
                      <span>
                        <span className="block font-display text-[15.5px] font-bold">{e.label}</span>
                        <span className="mt-1 block text-[13.5px] leading-[1.5] pub-ink-2">{e.text}</span>
                      </span>
                      <ArrowRight size={16} className="mt-1 shrink-0 pub-accent" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <p className="mt-12 flex gap-2 rounded-[14px] border pub-line p-4 text-[13.5px] leading-[1.6] pub-ink-3">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              Contenido informativo; no constituye asesoría legal. Verifica siempre en la fuente oficial y consulta a un abogado para tu caso concreto.
            </p>
          </div>
        </Container>
      </article>

      {related.length > 0 && (
        <section className="pub-lav py-16">
          <Container>
            <h2 className="pub-h2 !text-[clamp(24px,3vw,32px)]">Artículos relacionados</h2>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug}><BlogCard post={p} /></li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      <CtaFinal />
      <JsonLd
        data={[
          blogPostingLd({
            slug: post.slug,
            title: post.title,
            description: post.description,
            image: ogImageFor(post.slug),
            publishedAt: post.publishedAt,
            updatedAt: post.updatedAt,
            keywords: [post.keyword, ...post.tags],
          }),
          faqLd(post.faq, path),
        ]}
      />
    </>
  );
}

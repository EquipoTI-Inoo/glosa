import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { BlogCard } from "@/components/public/BlogCard";
import { FeatureMockup } from "@/components/public/FeatureMockup";
import { Container, CtaFinal, DirectAnswer, FaqSection, HeroCtas, PageHero } from "@/components/public/blocks";
import { getPost } from "@/lib/blog/posts";
import type { FeaturePageContent } from "@/lib/public/features";
import type { BlogPost } from "@/lib/blog/types";

export function GradTitle({ text, grad }: { text: string; grad: string }) {
  const i = text.indexOf(grad);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="v6-grad">{grad}</span>
      {text.slice(i + grad.length)}
    </>
  );
}

export function FeatureTemplate({ page, parent = { name: "Funcionalidades", path: "/funcionalidades" } }: { page: FeaturePageContent; parent?: { name: string; path: string } | null }) {
  const posts = page.posts.map(getPost).filter((p): p is BlogPost => Boolean(p));
  const crumbs = parent ? [parent, { name: page.crumb, path: page.path }] : [{ name: page.crumb, path: page.path }];
  return (
    <>
      <PageHero
        eyebrow={page.eyebrow}
        crumbs={crumbs}
        title={<GradTitle text={page.h1} grad={page.h1Grad} />}
        lead={<p>{page.lead}</p>}
        aside={<FeatureMockup kind={page.mockup} />}
      >
        <HeroCtas secondary={{ href: "#como-funciona", label: "Cómo funciona" }} />
      </PageHero>

      {page.notice && (
        <div className="border-b border-[#EED0A2] bg-[#FDF3E3] text-[#8A5210]">
          <Container className="flex items-center gap-2 py-3 text-[14px] font-medium">
            <AlertTriangle size={16} aria-hidden="true" /> {page.notice}
          </Container>
        </div>
      )}

      <section className="pub-bg py-16 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-[1fr_320px]">
          <div className="max-w-[780px]">
            <DirectAnswer id="como-funciona" question={page.answer.q} answer={page.answer.a} />
            <div className="mt-14 space-y-12">
              {page.sections.map((s) => (
                <div key={s.h2} id={s.id} className="scroll-mt-28" data-reveal>
                  <h2 className="font-display text-[24px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[28px]">{s.h2}</h2>
                  {s.paragraphs.map((p) => (
                    <p key={p} className="mt-3 text-[16px] leading-[1.75] pub-ink-2">{p}</p>
                  ))}
                  {s.bullets && (
                    <ul className="mt-4 space-y-2">
                      {s.bullets.map((b) => (
                        <li key={b} className="flex gap-3 text-[15.5px] leading-[1.65] pub-ink-2">
                          <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C2A15A]" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start" aria-label="Enlaces relacionados">
            <div className="pub-card p-5">
              <p className="font-display text-[12px] font-bold uppercase tracking-[0.14em] pub-ink-3">También en LexIA</p>
              <ul className="mt-3 space-y-2">
                {page.related.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href} className="flex items-center justify-between gap-2 rounded-[10px] px-2 py-1.5 text-[15px] font-semibold hover:bg-[var(--p-lav)]">
                      {r.label} <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/funcionalidades" className="flex items-center justify-between gap-2 rounded-[10px] px-2 py-1.5 text-[15px] font-semibold hover:bg-[var(--p-lav)]">
                    Todas las funcionalidades <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            </div>
            <div className="rounded-[20px] bg-[#0A1428] p-5 text-white">
              <p className="font-display text-[17px] font-extrabold">¿Lo vemos con tus documentos?</p>
              <p className="mt-1.5 text-[14px] leading-[1.6] text-white/75">Coordinamos una demostración con ejemplos o documentos anonimizados.</p>
              <Link href="/demo" className="v6-btn-violet mt-4 w-full">Solicitar demostración</Link>
            </div>
          </aside>
        </Container>
      </section>

      {posts.length > 0 && (
        <section className="pub-bg pb-16">
          <Container>
            <h2 className="font-display text-[24px] font-extrabold tracking-[-0.03em]">Guías relacionadas</h2>
            <ul className="mt-6 grid gap-5 md:grid-cols-2">
              {posts.map((p) => (
                <li key={p.slug}><BlogCard post={p} /></li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      <FaqSection title={page.faqTitle} faqs={page.faq} path={page.path} />
      <CtaFinal />
    </>
  );
}

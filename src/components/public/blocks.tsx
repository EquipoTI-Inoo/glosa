import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { JsonLd } from "@/components/public/JsonLd";
import { faqLd, type Crumb, type Faq } from "@/lib/seo/jsonld";
import { cn } from "@/lib/cn";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

export function ExampleBadge({ className, label = "Ejemplo" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[6px] border border-[#EED0A2] bg-[#FDF3E3] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A5210]",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** Cabecera oscura de las páginas internas: miga de pan, H1 y respuesta de apoyo. */
export function PageHero({
  eyebrow,
  title,
  lead,
  crumbs,
  photo,
  children,
  aside,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  crumbs: Crumb[];
  photo?: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-[#120E1B] pb-14 pt-[108px] text-white lg:pb-20 lg:pt-[128px]">
      {photo && (
        <>
          <Image src={photo} alt="" fill priority sizes="100vw" className="object-cover object-center opacity-45" />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(18,14,27,0.7) 0%, rgba(18,14,27,0.55) 40%, rgba(18,14,27,0.92) 85%, #120E1B 100%), linear-gradient(90deg, rgba(18,14,27,0.85) 0%, rgba(18,14,27,0.3) 70%)",
            }}
          />
        </>
      )}
      {!photo && (
        <>
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#6D3BE6]/25 blur-[110px]" />
          <div aria-hidden="true" className="absolute -left-24 bottom-0 h-[260px] w-[260px] rounded-full bg-[#FFC49A]/12 blur-[100px]" />
        </>
      )}
      <Container className="relative">
        <Breadcrumbs items={crumbs} />
        <div className={cn("mt-6 grid gap-10", aside && "lg:grid-cols-[1.15fr_0.85fr] lg:items-center")}>
          <div>
            {eyebrow && <p className="v6-eyebrow-dark">{eyebrow}</p>}
            <h1 className="mt-4 max-w-[900px] font-display text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-[50px] lg:text-[60px]">
              {title}
            </h1>
            {lead && <div className="mt-5 max-w-[680px] text-[16.5px] leading-[1.7] text-white/85">{lead}</div>}
            {children}
          </div>
          {aside}
        </div>
      </Container>
    </section>
  );
}

export function HeroCtas({ secondary }: { secondary?: { href: string; label: string } }) {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <Link href="/demo" className="v6-btn-violet">
        Solicitar demostración
        <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
          <ArrowRight size={13} aria-hidden="true" />
        </span>
      </Link>
      {secondary && (
        <Link
          href={secondary.href}
          className="inline-flex items-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.06] px-5 py-3 font-display text-[14px] font-bold text-white backdrop-blur-sm transition hover:bg-white/[0.14]"
        >
          {secondary.label}
        </Link>
      )}
    </div>
  );
}

/** H2 en forma de pregunta + respuesta directa (AEO, 40–60 palabras). */
export function DirectAnswer({ id, question, answer, children }: { id?: string; question: string; answer: string; children?: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-28">
      <h2 className="pub-h2 pub-ink">{question}</h2>
      <p className="mt-5 rounded-[16px] border-l-4 border-[#B98AF0] bg-[var(--p-lav)] px-5 py-4 text-[17px] leading-[1.7] pub-ink">
        {answer}
      </p>
      {children}
    </div>
  );
}

export function FaqSection({
  id = "preguntas",
  title,
  faqs,
  path,
  eyebrow = "Preguntas frecuentes",
  className,
}: {
  id?: string;
  title: string;
  faqs: readonly Faq[];
  path: string;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <section id={id} className={cn("pub-lav scroll-mt-24 py-16 lg:py-24", className)} data-reveal>
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="v6-eyebrow">{eyebrow}</p>
          <h2 className="pub-h2 mt-4">{title}</h2>
          <p className="mt-4 max-w-[380px] text-[15px] leading-[1.7] pub-ink-2">
            ¿Te queda una duda? Cuéntanos tu caso en la{" "}
            <Link href="/demo" className="pub-link">solicitud de demostración</Link>.
          </p>
        </div>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <details key={faq.q} className="pub-faq pub-card group px-5 py-1" open={i === 0}>
              <summary className="flex items-start justify-between gap-4 py-4">
                <h3 className="font-display text-[16.5px] font-bold leading-snug pub-ink">{faq.q}</h3>
                <span className="pub-faq-icon mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[8px] pub-chip">
                  <Plus size={15} aria-hidden="true" />
                </span>
              </summary>
              <p className="pb-5 text-[15px] leading-[1.7] pub-ink-2">{faq.a}</p>
            </details>
          ))}
        </div>
      </Container>
      <JsonLd data={faqLd(faqs, path)} />
    </section>
  );
}

export function CtaFinal({
  title = "Solicita una demostración de LexIA",
  text = "Cuéntanos qué contratos, expedientes o consultas quieres trabajar y coordinamos una demostración con tu equipo jurídico.",
  headingId,
  extra,
}: {
  title?: string;
  text?: string;
  headingId?: string;
  extra?: ReactNode;
}) {
  return (
    <section className="pub-bg py-16 lg:py-20" data-reveal>
      <Container>
        <div className="relative overflow-hidden rounded-[28px] bg-[#120E1B] px-6 py-14 text-center text-white sm:px-12 lg:py-20">
          <div aria-hidden="true" className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-[#6D3BE6]/45 blur-[90px]" />
          <div aria-hidden="true" className="absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-[#FFC49A]/25 blur-[100px]" />
          <div className="relative mx-auto max-w-[720px]">
            <h2 id={headingId} className="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[46px]">
              {title.includes("LexIA") ? (
                <>
                  {title.replace(/LexIA.*$/, "")}
                  <span className="v6-grad">{title.match(/LexIA.*$/)?.[0]}</span>
                </>
              ) : (
                title
              )}
            </h2>
            <p className="mx-auto mt-4 max-w-[560px] text-[16px] leading-[1.7] text-white/80">{text}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/demo" className="v6-btn-violet">
                Solicitar demostración
                <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
              {extra ?? (
                <Link href="/funcionalidades" className="v6-btn-white">
                  Ver funcionalidades
                </Link>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function PhotoCard({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[22px]", className)}>
      <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" priority={priority} />
    </div>
  );
}

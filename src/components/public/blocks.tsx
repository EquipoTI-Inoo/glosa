import type { ReactNode } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ReadingField } from "@/components/public/ReadingField";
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
        "inline-flex items-center gap-1 rounded-[6px] border border-[#EED0A2] bg-[#FDF3E3] px-1.5 py-0.5 font-display text-[10px] font-semibold text-[#8A5210]",
        className,
      )}
    >
      {label}
    </span>
  );
}

/** Cabecera azul noche de las páginas internas: miga de pan, H1 y respuesta de apoyo. */
export function PageHero({
  eyebrow,
  title,
  lead,
  crumbs,
  children,
  aside,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  crumbs: Crumb[];
  children?: ReactNode;
  aside?: ReactNode;
}) {
  // Si repite la miga de pan, no aporta.
  const showEyebrow = Boolean(eyebrow) && !crumbs.some((crumb) => crumb.name === eyebrow);
  return (
    <section className="pub-night relative overflow-hidden pb-14 pt-[96px] lg:pb-20 lg:pt-[112px]">
      <ReadingField />
      <Container className="relative">
        <Breadcrumbs items={crumbs} />
        <div className={cn("mt-10 grid gap-12", aside && "lg:grid-cols-2 lg:items-center")}>
          <div className="min-w-0 max-w-[900px]" data-quiet>
            {showEyebrow && <p className="v6-eyebrow">{eyebrow}</p>}
            <h1 className={cn("mt-3 max-w-[900px]", aside ? "text-[clamp(38px,4.4vw,56px)] leading-[1.06]" : "pub-h1")}>{title}</h1>
            {lead && <div className="mt-5 max-w-[640px] text-[17px] leading-[1.65] pub-ink-2">{lead}</div>}
            {children}
          </div>
          {aside && <div data-quiet className="min-w-0">{aside}</div>}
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
      </Link>
      {secondary && (
        <Link
          href={secondary.href}
          className="v6-btn-white"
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
      <p className="mt-5 text-[19px] leading-[1.65] pub-ink">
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
  className,
}: {
  id?: string;
  title: string;
  faqs: readonly Faq[];
  path: string;
  className?: string;
}) {
  return (
    <section id={id} className={cn("pub-lav scroll-mt-24 py-16 lg:py-24", className)} data-reveal>
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="pub-h2">{title}</h2>
          <p className="mt-4 max-w-[380px] text-[15px] leading-[1.7] pub-ink-2">
            ¿Te queda una duda? Cuéntanos tu caso en la{" "}
            <Link href="/demo" className="pub-link">solicitud de demostración</Link>.
          </p>
        </div>
        <div className="border-t pub-line">
          {faqs.map((faq, i) => (
            <details key={faq.q} className="pub-faq group border-b pub-line" open={i === 0}>
              <summary className="flex items-start justify-between gap-4 py-5">
                <h3 className="font-display text-[16.5px] font-semibold leading-snug pub-ink">{faq.q}</h3>
                <span className="pub-faq-icon mt-0.5 shrink-0 pub-ink-3">
                  <Plus size={20} aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-[640px] pb-6 text-[15.5px] leading-[1.7] pub-ink-2">{faq.a}</p>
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
        <div className="pub-glow rounded-[16px] px-6 py-16 sm:px-12 lg:px-16 lg:py-24">
          <div className="max-w-[720px]">
            <h2 id={headingId} className="pub-h2">{title}</h2>
            <p className="mt-4 max-w-[560px] text-[17px] leading-[1.65] pub-ink-2">{text}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/demo" className="v6-btn-violet">
                Solicitar demostración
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

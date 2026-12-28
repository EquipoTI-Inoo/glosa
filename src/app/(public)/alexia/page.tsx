import Link from "next/link";
import { Mic, PanelRight, Scissors } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { AgentStepper } from "@/components/public/AgentStepper";
import { AlexiaHeroDemo } from "@/components/public/AlexiaHeroDemo";
import { BlogCard } from "@/components/public/BlogCard";
import { FeatureMockup } from "@/components/public/FeatureMockup";
import { JsonLd } from "@/components/public/JsonLd";
import { Container, CtaFinal, DirectAnswer, FaqSection, HeroCtas, PageHero } from "@/components/public/blocks";
import { AGENT_STEPS } from "@/lib/public/agent-steps";
import { getPost } from "@/lib/blog/posts";
import type { BlogPost } from "@/lib/blog/types";
import { brand } from "@/lib/brand";
import { softwareLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/alexia";

export const metadata = pageMetadata({
  title: "Alexia, asistente jurídica con IA para abogados | LexIA",
  description:
    "Alexia es la asistente jurídica de LexIA: lee el expediente, cruza fuentes, señala hallazgos con su pasaje exacto y prepara propuestas que tú apruebas.",
  path: PATH,
});

const FAQ = [
  {
    q: "¿Qué modelo de inteligencia artificial usa Alexia?",
    a: "Alexia funciona sobre un modelo de lenguaje de última generación integrado en LexIA, combinado con una capa que recupera los pasajes del expediente y de las fuentes consultadas. Lo importante para el abogado es que cada respuesta muestra sus citas numeradas y que ninguna propuesta se aplica sin su revisión y aprobación.",
  },
  {
    q: "¿Alexia puede equivocarse?",
    a: "Sí. Alexia usa IA y puede cometer errores, por eso cada afirmación relevante lleva una cita enlazada al pasaje exacto para que la contrastes. La decisión final es siempre del abogado, y ningún documento sale del estudio sin revisión humana. Para normas y jurisprudencia, verifica también en la fuente oficial.",
  },
  {
    q: "¿Qué diferencia hay entre Alexia y un agente de Equipo IA?",
    a: "Alexia es la asistente con la que conversas sobre cualquier expediente. Un agente de Equipo IA es un asistente especializado que creas en 7 pasos para una tarea concreta, como vigilar plazos o preparar resúmenes, con su propio conocimiento, funciones, nivel de autonomía y horario, y que pruebas antes de activarlo.",
  },
  {
    q: "¿Cómo se usa la extensión de Chrome de Alexia?",
    a: "La extensión «LexIA · Alexia» abre a Alexia en el panel lateral del navegador para consultar sin cambiar de pestaña, recortar páginas jurídicas y guardarlas en un caso, y capturar reuniones de Google Meet y Zoom como notas del expediente. Su activación para tu estudio se coordina durante la demostración.",
  },
];

export default function AlexiaPage() {
  const posts = ["como-verificar-citas-ia-juridica", "inteligencia-artificial-para-abogados-peru"].map(getPost).filter((p): p is BlogPost => Boolean(p));
  return (
    <>
      <PageHero
        eyebrow="Alexia"
        crumbs={[{ name: "Alexia", path: PATH }]}
        title={
          <>
            Alexia, la asistente jurídica <span className="v6-grad">con IA de LexIA</span>
          </>
        }
        lead={
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <AlexiaAvatar size="xl" mood="idle" className="shrink-0" />
            <p>Alexia lee el expediente, cruza fuentes, señala hallazgos con su pasaje exacto y prepara propuestas que tú apruebas.</p>
          </div>
        }
        aside={<AlexiaHeroDemo />}
      >
        <HeroCtas secondary={{ href: "#equipo-ia", label: "Ver Equipo IA" }} />
      </PageHero>

      <section className="pub-bg py-16 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <DirectAnswer
              question="¿Qué es Alexia y qué puede hacer por un abogado?"
              answer="Alexia es la asistente jurídica de LexIA, la plataforma de inteligencia jurídica para estudios en Perú. Lee contratos y expedientes, contrasta normas, detecta inconsistencias y prepara borradores. Cada afirmación lleva una cita numerada al pasaje exacto, y ninguna propuesta se aplica sin la revisión y aprobación del abogado responsable."
            />
            <div className="mt-12" data-reveal>
              <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Citas numeradas enlazadas al pasaje exacto</h2>
              <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                Cada afirmación relevante lleva un marcador [1], [2] o [3]. Al pulsarlo, el panel de fuentes muestra el fragmento literal del
                contrato, del expediente o de la ficha normativa, con su ubicación. Así separas lo que dice la fuente de lo que concluye Alexia.
                Más sobre cómo trazamos cada cita en <Link href="/fuentes-juridicas" className="pub-link">fuentes jurídicas</Link>.
              </p>
            </div>
          </div>
          <FeatureMockup kind="alexia" className="h-[430px] sm:h-[420px]" />
        </Container>
      </section>

      <section className="pub-lav py-16 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <FeatureMockup kind="revisor" />
          <div data-reveal>
            <h2 className="pub-h2 !text-[clamp(26px,3.2vw,36px)]">Comparaciones texto actual vs. sugerencia (redline)</h2>
            <p className="mt-4 text-[16px] leading-[1.75] pub-ink-2">
              Cuando Alexia propone un cambio, lo ves como redline: el texto actual tachado y la sugerencia subrayada, junto al hallazgo que lo
              motiva. Aceptas, editas o descartas cada propuesta. Es el mismo principio del{" "}
              <Link href="/funcionalidades/revisor-de-contratos" className="pub-link">revisor de contratos</Link>.
            </p>
            <h2 className="pub-h2 mt-12 !text-[clamp(26px,3.2vw,36px)]">Trabajo por caso, sin perder contexto</h2>
            <p className="mt-4 text-[16px] leading-[1.75] pub-ink-2">
              Consulta a Alexia desde un expediente y trabajará con sus documentos, notas, reuniones y plazos. Con la paleta ⌘K saltas entre
              casos y módulos sin perder el hilo. Conoce cómo se organiza en{" "}
              <Link href="/funcionalidades/expedientes-y-plazos" className="pub-link">expedientes y plazos</Link>.
            </p>
          </div>
        </Container>
      </section>

      <section id="equipo-ia" className="scroll-mt-20 bg-[#120E1B] py-16 text-white lg:py-24">
        <Container className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div data-reveal>
            <p className="v6-eyebrow-dark">Equipo IA</p>
            <h2 className="pub-h2 mt-4">
              Equipo IA: <span className="v6-grad">agentes para tareas del estudio</span>
            </h2>
            <p className="mt-4 text-[16px] leading-[1.75] text-white/80">
              Crea agentes especializados con su cara, su misión y su propio conocimiento. Define qué funciones pueden usar, cuánta autonomía
              tienen —por ejemplo, «Observa y avisa»— y en qué horario trabajan. Antes de activarlos, los pruebas con preguntas reales.
            </p>
            <ol className="mt-6 space-y-2">
              {AGENT_STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-[15px] text-white/88">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-white/10 font-display text-[12px] font-bold">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <AgentStepper />
        </Container>
      </section>

      <section id="extension" className="pub-bg scroll-mt-20 py-16 lg:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div data-reveal>
            <p className="v6-eyebrow">Extensión de Chrome</p>
            <h2 className="pub-h2 mt-4">Extensión de Chrome de LexIA · Alexia</h2>
            <p className="mt-4 text-[16px] leading-[1.75] pub-ink-2">
              Lleva a Alexia a tu navegador para trabajar fuera de la plataforma sin perder el vínculo con el expediente.
            </p>
            <ul className="mt-6 grid gap-3">
              {[
                { icon: PanelRight, t: "Panel lateral de Alexia", d: "Consulta sobre la página que estás leyendo sin cambiar de pestaña." },
                { icon: Scissors, t: "Recorte de páginas jurídicas", d: "Guarda normas, artículos o resoluciones en el caso correspondiente." },
                { icon: Mic, t: "Captura de reuniones de Google Meet y Zoom", d: "Convierte la reunión en una nota con acuerdos y pendientes." },
              ].map((item) => (
                <li key={item.t} className="pub-card flex gap-4 p-4">
                  <item.icon size={20} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-[16px] font-bold">{item.t}</h3>
                    <p className="mt-1 text-[14px] leading-[1.6] pub-ink-2">{item.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] bg-[#120E1B] p-6 text-white sm:p-8" data-reveal>
            <h2 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em]">
              Supervisión humana: <span className="v6-grad">Alexia propone, el abogado decide</span>
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.75] text-white/80">
              Alexia acelera la lectura y el contraste, pero no decide por ti. Cada cambio se propone, cada cita se puede abrir y ningún documento
              sale del estudio sin revisión humana.
            </p>
            <p className="mt-4 rounded-[14px] border border-white/12 bg-white/[0.05] p-4 text-[13.5px] leading-[1.65] text-white/75">{brand.disclaimer}</p>
          </div>
        </Container>
      </section>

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

      <FaqSection title="Preguntas frecuentes sobre Alexia" faqs={FAQ} path={PATH} />
      <CtaFinal />
      <JsonLd data={softwareLd()} />
    </>
  );
}

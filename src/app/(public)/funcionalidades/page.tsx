import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FeatureMockup } from "@/components/public/FeatureMockup";
import { JsonLd } from "@/components/public/JsonLd";
import { Container, CtaFinal, DirectAnswer, FaqSection, HeroCtas, PageHero } from "@/components/public/blocks";
import type { MockupKey } from "@/lib/public/features";
import { softwareLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/site";
import { cn } from "@/lib/cn";

const PATH = "/funcionalidades";

export const metadata = pageMetadata({
  title: "Software jurídico con IA para estudios en Perú | LexIA",
  description:
    "Módulos de LexIA: Alexia, revisor de contratos con redline, jurisprudencia y normas, redactor, asistente documental, expedientes, agenda y radar de plazos.",
  path: PATH,
});

type Row = { id: string; h2: string; text: string; bullets: string[]; href: string; cta: string; mockup?: MockupKey; photo?: string };

const ROWS: Row[] = [
  {
    id: "alexia",
    h2: "Alexia · Conversación y Equipo IA",
    text: "Alexia es la asistente jurídica de LexIA: responde sobre el expediente con citas numeradas al pasaje exacto. Con Equipo IA creas agentes propios en 7 pasos para tareas recurrentes del estudio.",
    bullets: ["Citas [1] [2] [3] con panel de fuentes", "Contexto por expediente y paleta ⌘K", "Agentes con autonomía y horario definidos por ti"],
    href: "/alexia",
    cta: "Conocer a Alexia",
    mockup: "alexia",
  },
  {
    id: "revisor",
    h2: "Revisor y redline: revisión contractual con control de cambios",
    text: "Hallazgos ordenados por severidad, cada uno enlazado a su cláusula, con el texto original frente a la alternativa sugerida. Aceptas o descartas cada cambio y exportas a Word.",
    bullets: ["Riesgo alto, medio y bajo", "Redline de inserciones y eliminaciones", "Historial de revisiones"],
    href: "/funcionalidades/revisor-de-contratos",
    cta: "Ver el revisor",
    mockup: "revisor",
  },
  {
    id: "jurisprudencia",
    h2: "Jurisprudencia, normas y biblioteca virtual",
    text: "Búsqueda con operadores lógicos y filtros por materia, órgano, periodo y sentido del fallo, analytics de resultados y una biblioteca del estudio con lector anotado. Corpus de demostración: verifica siempre en la fuente oficial.",
    bullets: ["Operadores Y, O, NO y frases exactas", "Analytics por sentido del fallo y año", "Lector con subrayado y notas"],
    href: "/funcionalidades/jurisprudencia-y-normas",
    cta: "Ver jurisprudencia y normas",
    mockup: "jurisprudencia",
  },
  {
    id: "redactor",
    h2: "Redactor con plantillas peruanas",
    text: "Plantillas para la práctica peruana, variables del caso que se completan desde el expediente, propuestas de Alexia con su fuente y exportación nativa a .docx.",
    bullets: ["Cartas notariales, escritos y contratos", "Editor tipo Word con tablas y estilos", "Exportación .docx"],
    href: "/funcionalidades/redactor",
    cta: "Ver el redactor",
    mockup: "redactor",
  },
  {
    id: "documental",
    h2: "Asistente documental: resúmenes y comparación de versiones",
    text: "Resume documentos extensos con referencias exactas y compara dos versiones de un contrato cláusula a cláusula, distinguiendo cambios de fondo y de forma.",
    bullets: ["Resúmenes con enlace al pasaje", "Comparación de versiones", "Búsqueda de datos concretos"],
    href: "/funcionalidades/asistente-documental",
    cta: "Ver el asistente documental",
    mockup: "documental",
  },
  {
    id: "expedientes",
    h2: "Expedientes, clientes, agenda, reuniones y radar de plazos",
    text: "Cada caso reúne documentos, notas, fuentes, reuniones y vencimientos. La agenda y el radar de plazos ordenan lo urgente y la extensión de Chrome convierte reuniones de Meet y Zoom en notas.",
    bullets: ["Clientes con RUC o DNI y casos vinculados", "Radar de plazos con cuenta regresiva", "Notas de reuniones con acuerdos"],
    href: "/funcionalidades/expedientes-y-plazos",
    cta: "Ver expedientes y plazos",
    mockup: "plazos",
  },
  {
    id: "cronologia",
    h2: "Cronología, analytics y herramientas",
    text: "La cronología ordena los hechos de un caso con su fuente y ayuda a detectar contradicciones. Analytics resume la actividad del estudio y las herramientas reúnen utilidades jurídicas de uso diario.",
    bullets: ["Hechos ordenados con su documento de origen", "Indicadores de actividad del estudio", "Utilidades para el trabajo diario"],
    href: "/funcionalidades/expedientes-y-plazos",
    cta: "Ver gestión de expedientes",
    photo: "/fotos/trabajo-escritorio.jpg",
  },
];

const FAQ = [
  {
    q: "¿Qué módulos incluye LexIA?",
    a: "LexIA incluye Alexia y Equipo IA, el revisor de contratos con redline, jurisprudencia y normas con biblioteca virtual, el redactor con plantillas peruanas, el asistente documental, y la gestión de clientes, casos, agenda, reuniones, radar de plazos y cronología, además de la extensión de Chrome. Todos comparten el mismo expediente y los mismos permisos.",
  },
  {
    q: "¿Los módulos se pueden usar por separado?",
    a: "Sí, cada módulo funciona por sí solo, pero todos comparten el expediente del cliente. Un contrato revisado en el revisor queda disponible para el redactor, Alexia y el asistente documental, y sus plazos aparecen en el radar. Así se evita copiar información entre herramientas y se conserva el contexto del caso.",
  },
  {
    q: "¿LexIA sirve para estudios pequeños y abogados independientes?",
    a: "Sí. LexIA está pensada para estudios corporativos, áreas de litigios y arbitraje, gerencias legales in-house y abogados independientes. Los accesos se organizan por estudio y por perfil, de modo que un abogado independiente puede usar los mismos módulos que un equipo grande, con la configuración que necesite.",
  },
];

export default function FuncionalidadesPage() {
  return (
    <>
      <PageHero
        eyebrow="Funcionalidades"
        crumbs={[{ name: "Funcionalidades", path: PATH }]}
        title={
          <>
            Software jurídico con IA para el <span className="v6-grad">trabajo diario del estudio</span>
          </>
        }
        lead={
          <p>
            LexIA, plataforma de inteligencia jurídica para estudios en Perú, reúne en un solo entorno la consulta con Alexia, la revisión de contratos,
            la jurisprudencia, la redacción y la gestión de expedientes y plazos.
          </p>
        }
        photo="/fotos/ciudad-anochecer.jpg"
      >
        <HeroCtas secondary={{ href: "#modulos", label: "Ver los módulos" }} />
      </PageHero>

      <section className="pub-bg py-16 lg:py-20">
        <Container className="max-w-[900px]">
          <DirectAnswer id="modulos" question="¿Qué módulos incluye LexIA?" answer={FAQ[0].a} />
          <nav aria-label="Módulos" className="mt-8 flex flex-wrap gap-2">
            {ROWS.map((r) => (
              <a key={r.id} href={`#${r.id}`} className="rounded-[10px] border pub-line bg-[var(--p-card)] px-3 py-1.5 text-[14px] font-semibold hover:bg-[var(--p-lav)]">
                {r.h2.split(/[:·]/)[0].trim()}
              </a>
            ))}
          </nav>
        </Container>
      </section>

      {ROWS.map((row, i) => (
        <section key={row.id} id={row.id} className={cn("scroll-mt-20 py-14 lg:py-20", i % 2 === 0 ? "pub-lav" : "pub-bg")}>
          <Container className="grid gap-10 lg:grid-cols-2 lg:items-center" >
            <div className={cn(i % 2 === 1 && "lg:order-2")} data-reveal>
              <p className="v6-eyebrow">{String(i + 1).padStart(2, "0")} — Módulo</p>
              <h2 className="pub-h2 mt-3 !text-[clamp(26px,3.2vw,36px)]">{row.h2}</h2>
              <p className="mt-4 text-[16px] leading-[1.75] pub-ink-2">{row.text}</p>
              <ul className="mt-5 space-y-2">
                {row.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-[15px] pub-ink-2">
                    <span aria-hidden="true" className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B98AF0]" />
                    {b}
                  </li>
                ))}
              </ul>
              <Link href={row.href} className="mt-6 inline-flex items-center gap-1.5 font-semibold pub-accent">
                {row.cta} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className={cn(i % 2 === 1 && "lg:order-1")}>
              {row.mockup ? (
                <FeatureMockup kind={row.mockup} />
              ) : (
                <div className="relative h-[400px] overflow-hidden rounded-[22px]">
                  <Image src={row.photo!} alt="Escritorio de trabajo con documentos, fotografía ilustrativa" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
            </div>
          </Container>
        </section>
      ))}

      <FaqSection title="Preguntas frecuentes sobre los módulos de LexIA" faqs={FAQ} path={PATH} />
      <CtaFinal />
      <JsonLd data={softwareLd()} />
    </>
  );
}

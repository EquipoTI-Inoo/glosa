import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  FileSearch,
  FileText,
  Gavel,
  History,
  Library,
  Lock,
  MessageSquareText,
  Mic,
  PanelRight,
  PenLine,
  Scissors,
  Scale,
  ShieldCheck,
  UserCheck,
  Users,
  User,
  type LucideIcon,
} from "lucide-react";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { EntityLogoMark, entityLogoNeedsLabel } from "@/components/public/EntityLogoMark";
import { AgentStepper } from "@/components/public/AgentStepper";
import { BlogCard } from "@/components/public/BlogCard";
import { CountUp } from "@/components/public/CountUp";
import { PeruMap } from "@/components/public/PeruMap";
import { ProductTabs } from "@/components/public/ProductTabs";
import { ReadingField } from "@/components/public/ReadingField";
import { SceneCard } from "@/components/public/BenefitScenes";
import { WorkspaceDemo } from "@/components/public/WorkspaceDemo";
import { Container, CtaFinal, FaqSection } from "@/components/public/blocks";
import { DemoDialogButton } from "@/components/public/DemoDialogButton";
import { latestPosts } from "@/lib/blog/posts";
import { DIRECTORY_COUNT, DIRECTORY_COUNT_LABEL, FEATURED_ENTITIES, HOME_FAQ, MODULES } from "@/lib/public/content";
import { cn } from "@/lib/cn";
import { ENTITY_DEFINITION } from "@/lib/seo/site";

const PRINCIPLES_HERO = [
  { title: "Citas al pasaje exacto", text: "Cada observación enlaza al fragmento que la sustenta." },
  { title: "Revisión humana siempre", text: "Nada se aplica ni sale del estudio sin tu aprobación." },
  { title: "Pensada para el derecho peruano", text: "Plantillas, plazos y referencias del ordenamiento nacional." },
];

const BENEFITS = [
  {
    scene: "contrato" as const,
    title: "Revisa contratos sin perder el hilo",
    text: "Hallazgos por severidad, cada uno enlazado a su cláusula, con el texto original frente a la alternativa sugerida.",
    href: "/funcionalidades/revisor-de-contratos",
  },
  {
    scene: "normas" as const,
    title: "Encuentra la norma y el criterio que aplican",
    text: "Búsqueda con operadores y filtros, y respuestas de Alexia con citas [1] [2] [3] que abres en un clic.",
    href: "/funcionalidades/jurisprudencia-y-normas",
  },
  {
    scene: "plazos" as const,
    title: "Organiza plazos, reuniones y expedientes",
    text: "Casos, clientes, agenda, notas de reuniones y radar de plazos en el mismo lugar que tus documentos.",
    href: "/funcionalidades/expedientes-y-plazos",
  },
];

const HOW_STEPS = [
  { title: "Abre el expediente", text: "Carga el contrato, la demanda o los documentos del caso dentro del expediente del cliente." },
  { title: "Consulta a Alexia", text: "Pregunta en lenguaje natural o lanza una revisión. Alexia lee, contrasta y propone." },
  { title: "Verifica cada cita", text: "Pulsa [1] [2] [3] y revisa el pasaje literal en el panel de fuentes antes de usarlo." },
  { title: "Tú decides y exportas", text: "Acepta, edita o descarta cada propuesta y exporta la versión final a Word (.docx)." },
];

const AUDIENCES = [
  { icon: Building2, title: "Estudios corporativos", text: "Revisión contractual, consultas normativas con fuentes y control de cambios para equipos que asesoran a empresas." },
  { icon: Gavel, title: "Litigios y arbitraje", text: "Expedientes ordenados, cronología de hechos, radar de plazos procesales y borradores de escritos con citas." },
  { icon: Briefcase, title: "Gerencias legales in-house", text: "Contratos de la operación, consultas normativas rápidas y control de vencimientos del área legal." },
  { icon: User, title: "Abogados independientes", text: "Un asistente que lee contigo, propone con fuentes y te deja la última palabra, con exportación a Word." },
];

const PRINCIPLES = [
  { icon: BadgeCheck, title: "Trazabilidad", text: "Cada respuesta separa lo que dice la fuente de lo que concluye Alexia, con el pasaje a un clic." },
  { icon: UserCheck, title: "Revisión humana", text: "Los cambios se proponen en redline y el abogado los acepta uno a uno. Nada se aplica solo." },
  { icon: Lock, title: "Confidencialidad", text: "Acceso con cuenta del estudio, separación por estudio y permisos por perfil." },
];

const MODULE_ICONS: Record<(typeof MODULES)[number], LucideIcon> = {
  "Alexia · Conversación": MessageSquareText,
  "Revisor y redline": FileSearch,
  Redactor: PenLine,
  "Equipo IA": Users,
  "Radar de plazos": CalendarClock,
  "Jurisprudencia y normas": Scale,
  "Asistente documental": FileText,
  Agenda: Calendar,
  "Notas y reuniones": Mic,
  Cronología: History,
  "Biblioteca virtual": Library,
  "Clientes y casos": Briefcase,
  "Extensión de Chrome": PanelRight,
};

const SECURITY = [
  { icon: ShieldCheck, title: "Acceso con cuenta y separación por estudio", text: "Cada estudio trabaja en su propio espacio; solo las cuentas autorizadas acceden." },
  { icon: Users, title: "Permisos por perfil", text: "Socios, abogados y practicantes ven y hacen lo que su perfil permite." },
  { icon: FileText, title: "Documentos que no entrenan modelos públicos", text: "Según la política de privacidad, se usan para asistir a tu equipo." },
  { icon: MessageSquareText, title: "Derechos ARCO", text: "Acceso, rectificación, cancelación y oposición conforme a la Ley N.º 29733." },
];

const FIGURES: { value: ReactNode; label: string; mono?: boolean }[] = [
  { value: <CountUp value={DIRECTORY_COUNT} />, label: "entidades peruanas en el directorio de fuentes" },
  { value: <CountUp value={7} />, label: "pasos para crear un agente de Equipo IA" },
  { value: ".docx", label: "exportación nativa a Word desde Redactor y Revisor" },
  { value: "[1][2][3]", label: "citas enlazadas al pasaje exacto de su fuente", mono: true },
];

export function HomeView() {
  const posts = latestPosts(3);
  return (
    <>
      {/* ============ 1. PORTADA ============ */}
      <section className="home-pub-hero relative overflow-hidden pt-[112px] text-white lg:pt-[140px]">
        <ReadingField />
        <Container className="relative">
          <div className="pub-hero-copy max-w-[760px]" data-quiet>
            <h1 className="pub-h1">Inteligencia artificial para abogados y estudios jurídicos en Perú</h1>
            <div className="mt-7">
              <p className="max-w-[620px] text-[17px] leading-[1.65] pub-ink-2">
                LexIA es la plataforma de inteligencia jurídica para revisar contratos, consultar normas, redactar escritos y ordenar
                expedientes junto a Alexia, con cada observación enlazada a su fuente.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/demo" className="v6-btn-violet">Solicitar demostración</Link>
                <a href="#demo" className="v6-btn-white">Recorrer la plataforma</a>
              </div>
            </div>
          </div>
          <div data-quiet className="workspace-stage mt-14 lg:mt-20">
            <WorkspaceDemo />
          </div>
        </Container>
      </section>

      <section className="pub-bg py-14 lg:py-16" aria-label="Principios de LexIA">
        <Container>
          <ul className="grid gap-8 sm:grid-cols-3 lg:gap-12">
            {PRINCIPLES_HERO.map((p) => (
              <li key={p.title}>
                <p className="font-display text-[17px] font-semibold tracking-[-0.015em]">{p.title}</p>
                <p className="mt-1.5 text-[15px] leading-[1.6] pub-ink-2">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 2. QUÉ ES + QUÉ HACE ============ */}
      <section id="que-hace" className="pub-bg scroll-mt-16 pb-16 lg:pb-24">
        <Container>
          <div className="grid gap-6 border-t pub-line pt-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:pt-20" data-reveal>
            <h2 className="pub-h2">¿Qué es LexIA?</h2>
            <div>
              <p className="text-[19px] leading-[1.65]">{ENTITY_DEFINITION}</p>
              <p className="mt-4 text-[16px] leading-[1.7] pub-ink-2">
                Conoce todos los módulos en <Link href="/funcionalidades" className="pub-link">funcionalidades</Link> o descubre cómo trabaja{" "}
                <Link href="/alexia" className="pub-link">Alexia</Link>.
              </p>
            </div>
          </div>

          <ul className="mt-14 grid gap-4 md:grid-cols-3" data-reveal="stagger">
            {BENEFITS.map((b) => (
              <li key={b.title} className="group">
                <SceneCard scene={b.scene} className="flex h-full flex-col">
                <h3 className="mt-7 font-display text-[20px] font-semibold leading-snug">{b.title}</h3>
                <p className="mb-6 mt-2 text-[15px] leading-[1.65] pub-ink-2">{b.text}</p>
                <Link href={b.href} className="mt-auto inline-flex items-center gap-1.5 text-[15px] font-medium pub-accent after:absolute after:inset-0 after:rounded-[16px]">
                  Ver módulo <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                </SceneCard>
              </li>
            ))}
          </ul>

          <h3 className="mt-14 font-display text-[17px] font-semibold">Todo tu trabajo jurídico, en una sola plataforma</h3>
          <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-3.5" aria-label="Módulos de LexIA">
            {MODULES.map((m) => {
              const Icon = MODULE_ICONS[m];
              return (
                <li key={m} className="inline-flex items-center gap-2.5 text-[15px] pub-ink-2">
                  <Icon size={17} aria-hidden="true" className="shrink-0 pub-ink-3" />
                  {m}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* ============ 3. DEMO INTERACTIVA ============ */}
      <section id="demo" className="pub-lav scroll-mt-16 py-16 lg:py-24">
        <Container>
          <div className="max-w-[760px]">
            <h2 className="pub-h2">Un solo entorno para el trabajo diario del estudio</h2>
            <p className="mt-4 text-[17px] leading-[1.65] pub-ink-2">Recorre los módulos y pulsa las citas para ver su fuente.</p>
          </div>
          <div className="mt-10">
            <ProductTabs />
          </div>
        </Container>
      </section>

      {/* ============ 4. CÓMO FUNCIONA ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container>
          <h2 className="pub-h2 max-w-[720px]" data-reveal>De la consulta al escrito, con cada paso a la vista</h2>
          <ol className="pub-steps mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-[var(--p-line-strong)] pt-5">
                <span className="font-mono text-[14px] pub-accent">{i + 1}</span>
                <h3 className="mt-3 font-display text-[18px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.65] pub-ink-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ============ 5. ALEXIA: EQUIPO IA + EXTENSIÓN ============ */}
      <section id="alexia" className="pub-night pub-aurora scroll-mt-16 py-16 lg:py-24">
        <Container>
          <div className="max-w-[760px]" data-reveal>
            <AlexiaSpark size={64} tone="light" motion="idle" title="Alexia" />
            <h2 className="pub-h2 mt-6">Conoce a Alexia, la asistente jurídica de LexIA</h2>
            <p className="mt-4 text-[17px] leading-[1.65] pub-ink-2">
              Alexia lee el expediente, cruza fuentes y prepara propuestas que tú apruebas. Además, puedes armar tu propio equipo de agentes y
              llevarla al navegador. <Link href="/alexia" className="pub-link">Conoce a Alexia</Link>.
            </p>
          </div>

          <div className="mt-14 grid gap-10 border-t pub-line pt-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16" data-reveal>
            <div>
              <p className="v6-eyebrow">Equipo IA</p>
              <h3 className="mt-3 font-display text-[26px] font-semibold leading-tight sm:text-[30px]">Arma tu equipo de agentes jurídicos en 7 pasos</h3>
              <p className="mt-3 text-[16px] leading-[1.7] pub-ink-2">
                Cada agente tiene su cara, su misión, su propio conocimiento y un nivel de autonomía que tú defines, como «Observa y avisa».
                Pruébalo antes de activarlo.
              </p>
              <Link href="/alexia#equipo-ia" className="v6-btn-white mt-7">Ver Equipo IA</Link>
            </div>
            <AgentStepper />
          </div>

          <div id="extension" className="mt-14 scroll-mt-24 border-t pub-line pt-14" data-reveal>
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
              <div>
                <p className="v6-eyebrow">Extensión de Chrome</p>
                <h3 className="mt-3 font-display text-[26px] font-semibold leading-tight sm:text-[30px]">Alexia en tu navegador</h3>
                <p className="mt-3 text-[16px] leading-[1.7] pub-ink-2">
                  La extensión «LexIA · Alexia» acompaña tu trabajo fuera de la plataforma: consulta sin cambiar de pestaña, guarda lo que lees y
                  convierte reuniones en notas del caso.
                </p>
                <ul className="mt-6 space-y-3 text-[15px] pub-ink-2">
                  <li className="flex gap-3"><PanelRight size={18} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" /> Panel lateral de Alexia sobre cualquier página.</li>
                  <li className="flex gap-3"><Scissors size={18} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" /> Recorte de páginas jurídicas para guardarlas en un caso.</li>
                  <li className="flex gap-3"><Mic size={18} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" /> Captura de reuniones de Google Meet y Zoom como notas del expediente.</li>
                </ul>
              </div>
              <div className="relative h-[340px] overflow-hidden rounded-[16px] border border-white/10 bg-[#F4F6FA] text-[#111D36]">
                <div className="flex items-center gap-2 border-b border-[#111D36]/8 bg-white px-3 py-2 text-[11.5px] text-[#576072]">
                  <span className="h-2 w-2 rounded-full bg-[#CBD3DF]" /><span className="h-2 w-2 rounded-full bg-[#CBD3DF]" /><span className="h-2 w-2 rounded-full bg-[#CBD3DF]" />
                  <span className="ml-2 truncate rounded-[6px] bg-[#F4F6FA] px-2 py-0.5">portal-normativo.ejemplo.pe/ley</span>
                  <span className="ml-auto rounded-[6px] border border-[#CBD3DF] px-1.5 py-0.5 text-[11px] font-medium text-[#434B5B]">Ejemplo</span>
                </div>
                <div className="grid h-full grid-cols-[minmax(0,1fr)_150px] sm:grid-cols-[minmax(0,1fr)_220px]">
                  <div className="space-y-2 p-4">
                    <p className="font-display text-[13px] font-semibold">Artículo de norma consultada</p>
                    {[92, 84, 96, 70, 88, 60].map((w, i) => (
                      <span key={i} className={`block h-2 rounded-full ${i === 2 || i === 3 ? "bg-[#1E4FD8]/25" : "bg-[#111D36]/10"}`} style={{ width: `${w}%` }} />
                    ))}
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#111D36] px-2 py-1 text-[11px] text-white">
                      <Scissors size={11} aria-hidden="true" /> Recorte guardado<span className="hidden sm:inline">&nbsp;en EXP-2026-0142</span>
                    </div>
                  </div>
                  <div className="border-l border-[#111D36]/8 bg-white p-3">
                    <div className="flex items-center gap-2">
                      <AlexiaSpark size={18} />
                      <p className="font-display text-[12px] font-semibold">Alexia</p>
                    </div>
                    <p className="mt-2 rounded-[10px] bg-[#E8EDF5] p-2 text-[11.5px] leading-[1.5]">Este artículo se relaciona con la cláusula 9.ª del contrato <span className="cite">[1]</span>.</p>
                    <div className="mt-2 rounded-[10px] border border-[#111D36]/8 p-2 text-[11px] leading-[1.45]">
                      <p className="flex items-center gap-1 font-semibold"><Mic size={11} aria-hidden="true" /> Reunión · Meet</p>
                      <p className="text-[#576072]">3 acuerdos y 1 plazo detectados</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============ 6. PARA QUIÉN ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div data-reveal>
            <h2 className="pub-h2">¿Para quién es LexIA?</h2>
            <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2" data-reveal="stagger">
              {AUDIENCES.map((a) => (
                <li key={a.title}>
                  <a.icon size={22} className="pub-accent" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-[18px] font-semibold">{a.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-[1.65] pub-ink-2">{a.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative h-[320px] overflow-hidden rounded-[16px] lg:h-auto lg:min-h-[480px]" data-reveal>
            <Image src="/fotos/equipo-reunion.jpg" alt="Equipo de trabajo reunido alrededor de una mesa, fotografía ilustrativa" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
          </div>
        </Container>
      </section>

      {/* ============ 7. FUENTES + MAPA ============ */}
      <section className="pub-lav py-16 lg:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
            <div data-reveal>
              <p className="v6-eyebrow">Derecho peruano</p>
              <h2 className="pub-h2 mt-3">Fuentes verificables: cada cita enlazada a su pasaje</h2>
              <p className="mt-5 text-[17px] leading-[1.7] pub-ink-2">
                LexIA está pensada para el ordenamiento peruano: plantillas locales, plazos procesales, montos en soles y RUC, y un directorio de{" "}
                <strong className="font-semibold pub-ink">{DIRECTORY_COUNT_LABEL} entidades</strong> que va del Poder Judicial y el Tribunal Constitucional a
                SUNAT, INDECOPI, OSCE o la SMV. Cada respuesta muestra su pasaje para que lo contrastes en la fuente oficial.
              </p>
              <p className="mt-4 text-[14px] leading-[1.6] pub-ink-3">
                El corpus de jurisprudencia y normas del MVP es de demostración: verifica siempre en la fuente oficial.
              </p>
              <Link href="/fuentes-juridicas" className="v6-btn-dark mt-7">Explorar el directorio de fuentes</Link>
            </div>
            <PeruMap wave className="mx-auto h-auto w-full max-w-[400px]" />
          </div>

          <div className="mt-14 border-t pub-line pt-8">
            <ul className="grid grid-cols-2 items-center gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5" aria-label="Entidades del directorio de referencia">
              {FEATURED_ENTITIES.map((e) => (
                <li
                  key={e.short}
                  className="entity-chip group flex h-14 [&_img]:!max-w-[104px] sm:[&_img]:!max-w-[128px] items-center justify-center gap-2 text-[13px] font-medium text-[#434B5B] dark:rounded-[8px] dark:bg-[#E3E8EF]"
                >
                  <EntityLogoMark short={e.short} decorative />
                  {entityLogoNeedsLabel(e.short) ? e.short : <span className="sr-only">{e.short}</span>}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[13px] leading-[1.6] pub-ink-3">
              Entidades del directorio jurídico peruano de LexIA ({DIRECTORY_COUNT_LABEL}), como referencia temática; no implica integración con sus sistemas.
            </p>
          </div>
        </Container>
      </section>

      {/* ============ 8. CIFRAS DEL PRODUCTO ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container>
          <h2 className="pub-h2 max-w-[640px]" data-reveal>Lo que puedes comprobar hoy en LexIA</h2>
          <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" data-reveal="stagger">
            {FIGURES.map((figure) => (
              <div key={figure.label} className="flex flex-col-reverse justify-end border-t border-[var(--p-line-strong)] pt-5">
                <dt className="mt-3 text-[15px] leading-[1.55] pub-ink-2">{figure.label}</dt>
                <dd className={cn("flex h-12 items-center leading-none tracking-[-0.03em]", figure.mono ? "font-mono text-[32px]" : "font-display text-[48px] font-medium")}>
                  {figure.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* ============ 9. PRINCIPIOS ============ */}
          <div className="mt-20 grid gap-10 border-t pub-line pt-14 lg:mt-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pt-20">
            <div data-reveal>
              <h2 className="pub-h2">¿Alexia sustituye el criterio del abogado?</h2>
              <p className="mt-5 text-[17px] leading-[1.7] pub-ink-2">
                No. Alexia acelera la lectura, el contraste normativo y la detección de inconsistencias, pero cada conclusión muestra su pasaje
                exacto. Toda modificación o escrito requiere revisión y aprobación humana:{" "}
                <strong className="font-semibold pub-ink">Alexia propone, el abogado decide.</strong>
              </p>
            </div>
            <ul data-reveal>
              {PRINCIPLES.map((p) => (
                <li key={p.title} className="flex gap-5 border-b pub-line py-6 first:pt-0 last:border-0">
                  <p.icon size={22} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-[18px] font-semibold">{p.title}</h3>
                    <p className="mt-1 text-[15px] leading-[1.65] pub-ink-2">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* ============ 10. SEGURIDAD ============ */}
      <section className="pub-night pub-aurora py-16 lg:py-24">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div data-reveal>
            <h2 className="pub-h2">Seguridad, reserva profesional y Ley N.º 29733</h2>
            <p className="mt-5 text-[17px] leading-[1.7] pub-ink-2">
              La información del estudio está sujeta a reserva profesional. LexIA limita el acceso a las cuentas autorizadas, separa la
              información por estudio y por perfil, y orienta el tratamiento de datos personales a la Ley N.º 29733.
            </p>
            <Link href="/seguridad" className="v6-btn-white mt-7">Ver cómo protegemos la información</Link>
          </div>
          <ul data-reveal>
            {SECURITY.map((item) => (
              <li key={item.title} className="flex gap-5 border-b pub-line py-5 first:pt-0 last:border-0">
                <item.icon size={22} className="mt-0.5 shrink-0 pub-accent" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-[17px] font-semibold">{item.title}</h3>
                  <p className="mt-1 text-[15px] leading-[1.6] pub-ink-2">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 11. FAQ ============ */}
      <FaqSection title="Preguntas frecuentes sobre LexIA y Alexia" faqs={HOME_FAQ} path="/" />

      {/* ============ 12. BLOG ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
            <h2 className="pub-h2">Del blog de LexIA</h2>
            <Link href="/blog" className="inline-flex items-center gap-1.5 font-medium pub-accent">
              Ver todos los artículos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3" data-reveal="stagger">
            {posts.map((post) => (
              <li key={post.slug}>
                <BlogCard post={post} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 13. CIERRE ============ */}
      <CtaFinal
        extra={<DemoDialogButton className="v6-btn-white">Solicitar en un minuto</DemoDialogButton>}
      />
    </>
  );
}

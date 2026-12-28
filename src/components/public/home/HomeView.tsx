import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  Check,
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
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { AlexiaHeroDemo } from "@/components/public/AlexiaHeroDemo";
import { EntityLogoMark, entityLogoNeedsLabel } from "@/components/public/EntityLogoMark";
import { AgentStepper } from "@/components/public/AgentStepper";
import { BlogCard } from "@/components/public/BlogCard";
import { CountUp } from "@/components/public/CountUp";
import { PeruMap } from "@/components/public/PeruMap";
import { ProductTabs } from "@/components/public/ProductTabs";
import { Container, CtaFinal, FaqSection } from "@/components/public/blocks";
import { AGENT_STEPS } from "@/lib/public/agent-steps";
import { DemoDialogButton } from "@/components/public/DemoDialogButton";
import { latestPosts } from "@/lib/blog/posts";
import { DIRECTORY_COUNT, DIRECTORY_COUNT_LABEL, FEATURED_ENTITIES, HOME_FAQ, MODULES } from "@/lib/public/content";
import { ENTITY_DEFINITION } from "@/lib/seo/site";

const PRINCIPLES_HERO = [
  { title: "Citas al pasaje exacto", text: "Cada observación enlaza al fragmento que la sustenta." },
  { title: "Revisión humana siempre", text: "Nada se aplica ni sale del estudio sin tu aprobación." },
  { title: "Pensada para el derecho peruano", text: "Plantillas, plazos y referencias del ordenamiento nacional." },
];

const BENEFITS = [
  {
    icon: FileSearch,
    title: "Revisa contratos sin perder el hilo",
    text: "Hallazgos por severidad, cada uno enlazado a su cláusula, con el texto original frente a la alternativa sugerida.",
    href: "/funcionalidades/revisor-de-contratos",
  },
  {
    icon: Scale,
    title: "Encuentra la norma y el criterio que aplican",
    text: "Búsqueda con operadores y filtros, y respuestas de Alexia con citas [1] [2] [3] que abres en un clic.",
    href: "/funcionalidades/jurisprudencia-y-normas",
  },
  {
    icon: CalendarClock,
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

const COVERAGE_CHIPS: { short: string; mark: string }[] = [
  { short: "PJ", mark: "Poder Judicial" },
  { short: "TC", mark: "Tribunal Constitucional" },
  { short: "SUNAT", mark: "SUNAT" },
  { short: "INDECOPI", mark: "INDECOPI" },
  { short: "OSCE", mark: "OSCE" },
  { short: "SMV", mark: "SMV" },
  { short: "SBS", mark: "SBS" },
  { short: "SUNARP", mark: "SUNARP" },
  { short: "Tribunal Fiscal", mark: "Tribunal Fiscal" },
  { short: "SUNAFIL", mark: "SUNAFIL" },
  { short: "ANPD", mark: "ANPD" },
  { short: "Congreso", mark: "Congreso de la República" },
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

export function HomeView() {
  const posts = latestPosts(3);
  return (
    <>
      {/* ============ 1. HERO ============ */}
      <section className="relative overflow-hidden bg-[#120E1B] pt-[104px] text-white lg:pt-[120px]">
        <Image
          src="/fotos/hero-ciudad-atardecer.jpg"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-[center_38%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(18,14,27,0.62) 0%, rgba(18,14,27,0.22) 28%, rgba(18,14,27,0.38) 55%, rgba(24,14,40,0.88) 82%, #120E1B 100%), linear-gradient(90deg, rgba(20,12,32,0.78) 0%, rgba(20,12,32,0.3) 50%, rgba(20,12,32,0.05) 80%)",
          }}
        />
        <Container className="relative pb-12 lg:pb-16">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-12">
            <div>
              <span className="inline-flex items-center gap-2.5 rounded-full border border-white/18 bg-white/10 px-4 py-1.5 text-[13px] font-medium text-white/95 backdrop-blur-md">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[linear-gradient(100deg,#FFC49A,#F49AB6_48%,#B98AF0)] text-[#1B1626]">
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                </span>
                Inteligencia jurídica para estudios en el Perú
              </span>
              <h1 className="mt-6 font-display text-[40px] font-extrabold leading-[1.0] tracking-[-0.045em] sm:text-[58px] lg:text-[68px]">
                Inteligencia artificial <span className="v6-grad">para abogados y estudios jurídicos</span> en Perú
              </h1>
              <p className="mt-6 max-w-[560px] text-[16.5px] leading-[1.65] text-white/88">
                <strong className="font-semibold text-white">LexIA, plataforma de inteligencia jurídica para estudios en Perú.</strong>{" "}
                Revisa contratos, consulta normas y jurisprudencia, redacta escritos y ordena expedientes junto a Alexia, con cada
                observación enlazada a su fuente para que la decisión siempre sea tuya.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/demo" className="v6-btn-violet">
                  Solicitar demostración
                  <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                    <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </Link>
                <a
                  href="#demo"
                  className="inline-flex items-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.06] px-5 py-3 font-display text-[14px] font-bold text-white backdrop-blur-sm transition hover:bg-white/[0.14]"
                >
                  Recorrer la plataforma
                </a>
              </div>
            </div>
            <AlexiaHeroDemo />
          </div>

          <ul className="mt-12 grid gap-6 border-t border-white/12 pt-8 sm:grid-cols-3">
            {PRINCIPLES_HERO.map((p) => (
              <li key={p.title}>
                <p className="v6-grad font-display text-[19px] font-extrabold tracking-[-0.02em]">{p.title}</p>
                <p className="mt-1.5 text-[14px] leading-[1.6] text-white/75">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 2. TICKER ============ */}
      <section className="pub-bg border-b pub-line py-8" aria-label="Módulos y entidades de referencia">
        <Container>
          <p className="text-center font-display text-[12px] font-bold uppercase tracking-[0.14em] pub-ink-3">
            Todo tu trabajo jurídico, en una sola plataforma
          </p>
        </Container>
        <div className="border-y pub-line py-3.5">
          <div className="marquee mt-5">
            <ul className="marquee-track" aria-label="Módulos de LexIA">
              {[...MODULES, ...MODULES].map((m, i) => {
                const Icon = MODULE_ICONS[m];
                return (
                  <li
                    key={`${m}-${i}`}
                    aria-hidden={i >= MODULES.length || undefined}
                    className="group inline-flex shrink-0 items-center gap-2.5 px-2 font-display text-[14px] font-semibold tracking-[-0.01em] pub-ink-2 transition-colors duration-200 hover:text-[var(--p-ink)]"
                  >
                    <Icon size={15} strokeWidth={1.6} aria-hidden="true" className="shrink-0 opacity-55 transition-all duration-200 group-hover:opacity-100 group-hover:text-[var(--p-accent)]" />
                    {m}
                    <span aria-hidden="true" className="ml-3 h-3.5 w-px bg-[var(--p-line)]" />
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="marquee mt-3">
          <ul className="marquee-track is-reverse" aria-label="Entidades del directorio de referencia">
            {[...FEATURED_ENTITIES, ...FEATURED_ENTITIES].map((e, i) => (
              <li
                key={`${e.short}-${i}`}
                aria-hidden={i >= FEATURED_ENTITIES.length || undefined}
                className="entity-chip group inline-flex h-[72px] shrink-0 items-center gap-2.5 rounded-[14px] border border-transparent bg-transparent px-3 py-2 font-display text-[13px] font-bold text-[#3B3448] transition-all duration-300 hover:border-[color:var(--p-line)] hover:bg-[rgba(27,22,38,0.035)] dark:border-black/5 dark:bg-[#E9E2D8] dark:text-[#3B3448] dark:hover:border-[color:var(--p-accent)] dark:hover:bg-[#F3EEE8]"
              >
                <EntityLogoMark short={e.short} decorative />
                {entityLogoNeedsLabel(e.short) ? e.short : <span className="sr-only">{e.short}</span>}
              </li>
            ))}
          </ul>
        </div>
        <Container>
          <p className="mt-4 text-center text-[12.5px] pub-ink-3">
            Entidades del directorio jurídico peruano de LexIA ({DIRECTORY_COUNT_LABEL}), como referencia temática; no implica integración con sus sistemas.
          </p>
        </Container>
      </section>

      {/* ============ 3. QUÉ ES + QUÉ HACE ============ */}
      <section id="que-hace" className="pub-bg scroll-mt-24 py-16 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16" data-reveal>
            <div>
              <p className="v6-eyebrow">01 — Plataforma</p>
              <h2 className="pub-h2 mt-4">¿Qué es LexIA?</h2>
              <p className="mt-5 rounded-[16px] border-l-4 border-[#B98AF0] bg-[var(--p-lav)] px-5 py-4 text-[17px] leading-[1.7]">
                {ENTITY_DEFINITION}
              </p>
              <p className="mt-4 text-[15px] leading-[1.7] pub-ink-2">
                Conoce todos los módulos en <Link href="/funcionalidades" className="pub-link">funcionalidades</Link> o descubre cómo trabaja{" "}
                <Link href="/alexia" className="pub-link">Alexia</Link>.
              </p>
            </div>
            <div className="relative min-h-[380px]">
              <div className="absolute inset-0 overflow-hidden rounded-[22px]">
                <Image src="/fotos/profesional-oficina.jpg" alt="Profesional trabajando en una oficina, fotografía ilustrativa" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
              </div>
              <div className="absolute bottom-4 left-4 right-4 rounded-[18px] border border-[#1B1626]/10 bg-white p-4 text-[#1B1626] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.55)] sm:left-auto sm:w-[330px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[13px] font-bold">Cláusula 9.ª · Datos personales</span>
                  <span className="badge-risk badge-risk-medium">Media</span>
                </div>
                <p className="mt-2 text-[13px] leading-[1.55] text-[#4A4356]">
                  El contrato no informa la finalidad del tratamiento de datos del arrendatario <span className="cite">[3]</span>.
                </p>
                <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A5210]">Ejemplo</p>
              </div>
            </div>
          </div>

          <div className="mt-16" data-reveal>
            <h2 className="pub-h2 max-w-[640px]">
              Qué hace <span className="v6-grad">LexIA</span>
            </h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {BENEFITS.map((b) => (
                <li key={b.title} className="pub-card relative p-6 transition hover:-translate-y-0.5">
                  <span className="grid h-11 w-11 place-items-center rounded-[12px] pub-chip">
                    <b.icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-[19px] font-extrabold leading-snug tracking-[-0.02em]">{b.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-[1.65] pub-ink-2">{b.text}</p>
                  <Link href={b.href} className="mt-4 inline-flex items-center gap-1 text-[14px] font-semibold pub-accent after:absolute after:inset-0">
                    Ver módulo <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* ============ 4. DEMO INTERACTIVA ============ */}
      <section id="demo" className="relative scroll-mt-20 overflow-hidden bg-[#120E1B] py-16 text-white lg:py-24">
        <div aria-hidden="true" className="absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-[#6D3BE6]/25 blur-[120px]" />
        <Container className="relative">
          <div className="mx-auto max-w-[760px] text-center">
            <p className="v6-eyebrow-dark justify-center">02 — Así trabaja LexIA</p>
            <h2 className="pub-h2 mt-4">
              Un solo entorno para el <span className="v6-grad">trabajo diario del estudio</span>
            </h2>
            <p className="mt-4 text-[16px] leading-[1.7] text-white/78">
              Recorre los módulos. Usa las flechas del teclado para cambiar de pestaña y pulsa las citas para ver su fuente.
            </p>
          </div>
          <div className="mt-10">
            <ProductTabs />
          </div>
        </Container>
      </section>

      {/* ============ 5. CÓMO FUNCIONA ============ */}
      <section className="pub-lav py-16 lg:py-24">
        <Container>
          <div className="max-w-[720px]" data-reveal>
            <p className="v6-eyebrow">03 — Cómo funciona</p>
            <h2 className="pub-h2 mt-4">
              De la consulta al escrito, <span className="v6-grad">con cada paso a la vista</span>
            </h2>
          </div>
          <div className="relative mt-12" data-reveal>
            <div aria-hidden="true" className="pub-line-draw absolute left-[6%] right-[6%] top-[22px] hidden h-[2px] bg-gradient-to-r from-[#FFC49A] via-[#F49AB6] to-[#B98AF0] md:block" />
            <ol className="relative grid gap-6 md:grid-cols-4">
              {HOW_STEPS.map((s, i) => (
                <li key={s.title} className="relative">
                  <span className="relative grid h-11 w-11 place-items-center rounded-[12px] bg-[#1B1626] font-display text-[15px] font-extrabold text-white ring-4 ring-[var(--p-lav)]">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 font-display text-[18px] font-extrabold tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-[1.65] pub-ink-2">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      {/* ============ 6. ALEXIA: EQUIPO IA + EXTENSIÓN ============ */}
      <section id="alexia" className="relative scroll-mt-20 overflow-hidden bg-[#120E1B] py-16 text-white lg:py-24">
        <div aria-hidden="true" className="absolute -left-32 bottom-0 h-[360px] w-[360px] rounded-full bg-[#FFC49A]/10 blur-[110px]" />
        <Container className="relative">
          <div className="max-w-[760px]" data-reveal>
            <p className="v6-eyebrow-dark">04 — Alexia</p>
            <div className="mt-4 flex items-center gap-4">
              <AlexiaAvatar size="xl" mood="idle" className="shrink-0" />
              <h2 className="pub-h2 min-w-0">
                Conoce a Alexia, <span className="v6-grad">la asistente jurídica de LexIA</span>
              </h2>
            </div>
            <p className="mt-4 text-[16px] leading-[1.7] text-white/78">
              Alexia lee el expediente, cruza fuentes y prepara propuestas que tú apruebas. Además, puedes armar tu propio equipo de agentes y
              llevarla al navegador. <Link href="/alexia" className="font-semibold text-[#E3C3F6] underline underline-offset-4">Conoce a Alexia</Link>.
            </p>
          </div>

          <div className="mt-12 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center" data-reveal>
            <div>
              <span className="inline-flex items-center gap-2 rounded-[10px] bg-white/[0.07] px-3 py-1.5 text-[13px] font-semibold text-[#E3C3F6]">
                <Bot size={15} aria-hidden="true" /> Equipo IA
              </span>
              <h3 className="mt-4 font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[30px]">
                Arma tu equipo de agentes jurídicos en 7 pasos
              </h3>
              <p className="mt-3 text-[15px] leading-[1.7] text-white/78">
                Cada agente tiene su cara, su misión, su propio conocimiento y un nivel de autonomía que tú defines, como «Observa y avisa».
                Pruébalo antes de activarlo.
              </p>
              <ol className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {AGENT_STEPS.map((s, i) => (
                  <li key={s} className="flex items-center gap-2.5 text-[14px] text-white/88">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-white/10 font-display text-[11.5px] font-bold">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
            <AgentStepper />
          </div>

          <div id="extension" className="mt-16 scroll-mt-24 rounded-[28px] border border-white/10 bg-[#251C33] p-6 sm:p-10" data-reveal>
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-[10px] bg-white/[0.07] px-3 py-1.5 text-[13px] font-semibold text-[#E3C3F6]">
                  <PanelRight size={15} aria-hidden="true" /> Extensión de Chrome
                </span>
                <h3 className="mt-4 font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[30px]">Alexia en tu navegador</h3>
                <p className="mt-3 text-[15px] leading-[1.7] text-white/78">
                  La extensión «LexIA · Alexia» acompaña tu trabajo fuera de la plataforma: consulta sin cambiar de pestaña, guarda lo que lees y
                  convierte reuniones en notas del caso.
                </p>
                <ul className="mt-5 space-y-3 text-[14.5px] text-white/88">
                  <li className="flex gap-3"><PanelRight size={18} className="mt-0.5 shrink-0 text-[#FFC49A]" aria-hidden="true" /> Panel lateral de Alexia sobre cualquier página.</li>
                  <li className="flex gap-3"><Scissors size={18} className="mt-0.5 shrink-0 text-[#F49AB6]" aria-hidden="true" /> Recorte de páginas jurídicas para guardarlas en un caso.</li>
                  <li className="flex gap-3"><Mic size={18} className="mt-0.5 shrink-0 text-[#B98AF0]" aria-hidden="true" /> Captura de reuniones de Google Meet y Zoom como notas del expediente.</li>
                </ul>
                <Link href="/demo" className="v6-btn-violet mt-7">Solicitar demostración</Link>
              </div>
              <div className="relative h-[340px] overflow-hidden rounded-[18px] border border-white/10 bg-[#F6F1EC] text-[#1B1626]">
                <div className="flex items-center gap-2 border-b border-[#1B1626]/8 bg-white px-3 py-2 text-[11.5px] text-[#665F72]">
                  <span className="h-2 w-2 rounded-full bg-[#F49AB6]" /><span className="h-2 w-2 rounded-full bg-[#FFC49A]" /><span className="h-2 w-2 rounded-full bg-[#B98AF0]" />
                  <span className="ml-2 truncate rounded-[6px] bg-[#F6F1EC] px-2 py-0.5">portal-normativo.ejemplo.pe/ley</span>
                  <span className="ml-auto rounded-[6px] border border-[#EED0A2] bg-[#FDF3E3] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A5210]">Ejemplo</span>
                </div>
                <div className="grid h-full grid-cols-[minmax(0,1fr)_150px] sm:grid-cols-[minmax(0,1fr)_220px]">
                  <div className="space-y-2 p-4">
                    <p className="font-display text-[13px] font-bold">Artículo de norma consultada</p>
                    {[92, 84, 96, 70, 88, 60].map((w, i) => (
                      <span key={i} className={`block h-2 rounded-full ${i === 2 || i === 3 ? "bg-[#F49AB6]/45" : "bg-[#1B1626]/10"}`} style={{ width: `${w}%` }} />
                    ))}
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#1B1626] px-2 py-1 text-[11px] text-white">
                      <Scissors size={11} aria-hidden="true" /> Recorte guardado<span className="hidden sm:inline">&nbsp;en EXP-2026-0142</span>
                    </div>
                  </div>
                  <div className="border-l border-[#1B1626]/8 bg-white p-3">
                    <div className="flex items-center gap-2">
                      <AlexiaAvatar size="xs" mood="idle" label="" />
                      <p className="font-display text-[12px] font-bold">Alexia</p>
                    </div>
                    <p className="mt-2 rounded-[10px] bg-[#F1ECF4] p-2 text-[11.5px] leading-[1.5]">Este artículo se relaciona con la cláusula 9.ª del contrato <span className="cite">[1]</span>.</p>
                    <div className="mt-2 rounded-[10px] border border-[#1B1626]/8 p-2 text-[11px] leading-[1.45]">
                      <p className="flex items-center gap-1 font-semibold"><Mic size={11} aria-hidden="true" /> Reunión · Meet</p>
                      <p className="text-[#665F72]">3 acuerdos y 1 plazo detectados</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============ 7. PARA QUIÉN ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div data-reveal>
            <p className="v6-eyebrow">05 — Para quién</p>
            <h2 className="pub-h2 mt-4">
              ¿Para quién es <span className="v6-grad">LexIA</span>?
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {AUDIENCES.map((a) => (
                <li key={a.title} className="pub-card p-5">
                  <a.icon size={20} className="pub-accent" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-[17px] font-extrabold tracking-[-0.02em]">{a.title}</h3>
                  <p className="mt-1.5 text-[14px] leading-[1.6] pub-ink-2">{a.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative h-[420px] overflow-hidden rounded-[22px] lg:h-[560px]" data-reveal>
            <Image src="/fotos/equipo-reunion.jpg" alt="Equipo de trabajo reunido alrededor de una mesa, fotografía ilustrativa" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-[12px] bg-[#120E1B]/80 px-3 py-2 text-[13px] text-white backdrop-blur">
              <Users size={15} aria-hidden="true" /> Accesos por equipo y por perfil
            </div>
          </div>
        </Container>
      </section>

      {/* ============ 8. FUENTES + MAPA ============ */}
      <section className="pub-lav overflow-hidden py-16 lg:py-24">
        <Container className="grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div data-reveal>
            <p className="v6-eyebrow">06 — Derecho peruano</p>
            <h2 className="pub-h2 mt-4">
              Fuentes verificables: <span className="v6-grad">cada cita enlazada a su pasaje</span>
            </h2>
            <p className="mt-5 text-[16px] leading-[1.75] pub-ink-2">
              LexIA está pensada para el ordenamiento peruano: plantillas locales, plazos procesales, montos en soles y RUC, y un directorio de{" "}
              <strong className="pub-ink">{DIRECTORY_COUNT_LABEL} entidades</strong> que va del Poder Judicial y el Tribunal Constitucional a
              SUNAT, INDECOPI, OSCE o la SMV. Cada respuesta muestra su pasaje para que lo contrastes en la fuente oficial.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Entidades de referencia del directorio">
              {COVERAGE_CHIPS.map((c) => (
                <li key={c.short} className="entity-chip group inline-flex items-center gap-1.5 rounded-[10px] border border-transparent bg-transparent px-2 py-1 font-display text-[13px] font-bold text-[#3B3448] transition-all duration-300 hover:border-[color:var(--p-line)] hover:bg-[rgba(27,22,38,0.035)] dark:border-black/5 dark:bg-[#E9E2D8] dark:text-[#3B3448] dark:hover:border-[color:var(--p-accent)] dark:hover:bg-[#F3EEE8]">
                  <EntityLogoMark short={c.mark} size="chip" decorative />
                  {c.short}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] leading-[1.6] pub-ink-3">
              El directorio es una referencia temática de entidades peruanas. El corpus de jurisprudencia y normas del MVP es de demostración:
              verifica siempre en la fuente oficial.
            </p>
            <Link href="/fuentes-juridicas" className="v6-btn-dark mt-6">
              Explorar el directorio de fuentes <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="relative mx-auto w-full max-w-[460px]" data-reveal>
            <PeruMap className="h-auto w-full drop-shadow-[0_30px_40px_rgba(109,59,230,0.18)]" />
            <div className="absolute right-0 top-6 rounded-[16px] border border-[#1B1626]/10 bg-white p-3 text-[#1B1626] shadow-[0_20px_40px_-20px_rgba(0,0,0,0.4)]">
              <p className="font-display text-[24px] font-extrabold leading-none tracking-[-0.03em]">{DIRECTORY_COUNT_LABEL}</p>
              <p className="mt-1 text-[12px] text-[#4A4356]">entidades en el directorio</p>
            </div>
          </div>
        </Container>
      </section>

      {/* ============ 9. CIFRAS DEL PRODUCTO ============ */}
      <section className="pub-bg py-16 lg:py-20">
        <Container>
          <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(110deg,#FFC49A_0%,#F49AB6_50%,#B98AF0_100%)] p-8 text-[#120E1B] sm:p-12" data-reveal>
            <h2 className="max-w-[640px] font-display text-[28px] font-extrabold leading-[1.08] tracking-[-0.035em] sm:text-[38px]">
              Lo que puedes comprobar hoy en LexIA
            </h2>
            <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="sr-only">Entidades en el directorio</dt>
                <dd className="font-display text-[48px] font-extrabold leading-none tracking-[-0.04em] sm:text-[56px]">
                  <CountUp value={DIRECTORY_COUNT} />
                </dd>
                <dd className="mt-2 text-[14.5px] font-medium">entidades peruanas en el directorio de fuentes</dd>
              </div>
              <div>
                <dt className="sr-only">Pasos para crear un agente</dt>
                <dd className="font-display text-[48px] font-extrabold leading-none tracking-[-0.04em] sm:text-[56px]"><CountUp value={7} /></dd>
                <dd className="mt-2 text-[14.5px] font-medium">pasos para crear un agente de Equipo IA</dd>
              </div>
              <div>
                <dt className="sr-only">Formato de exportación</dt>
                <dd className="font-display text-[48px] font-extrabold leading-none tracking-[-0.04em] sm:text-[56px]">.docx</dd>
                <dd className="mt-2 text-[14.5px] font-medium">exportación nativa a Word desde Redactor y Revisor</dd>
              </div>
              <div>
                <dt className="sr-only">Citas numeradas</dt>
                <dd className="font-mono text-[34px] font-semibold leading-[1.4] tracking-[-0.02em] sm:text-[38px]">[1][2][3]</dd>
                <dd className="mt-2 text-[14.5px] font-medium">citas enlazadas al pasaje exacto de su fuente</dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>

      {/* ============ 10. PRINCIPIOS ============ */}
      <section className="pub-bg pb-16 lg:pb-24">
        <Container className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div data-reveal>
            <p className="v6-eyebrow">07 — Principios</p>
            <h2 className="pub-h2 mt-4">¿Alexia sustituye el criterio del abogado?</h2>
            <p className="mt-5 rounded-[16px] border-l-4 border-[#B98AF0] bg-[var(--p-lav)] px-5 py-4 text-[17px] leading-[1.7]">
              No. Alexia acelera la lectura, el contraste normativo y la detección de inconsistencias, pero cada conclusión muestra su pasaje
              exacto. Toda modificación o escrito requiere revisión y aprobación humana: <strong>Alexia propone, el abogado decide.</strong>
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1" data-reveal>
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="pub-card flex gap-4 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] pub-chip"><p.icon size={18} aria-hidden="true" /></span>
                <div>
                  <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em]">{p.title}</h3>
                  <p className="mt-1 text-[14px] leading-[1.6] pub-ink-2">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 11. SEGURIDAD ============ */}
      <section className="relative overflow-hidden bg-[#120E1B] py-16 text-white lg:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div data-reveal>
            <p className="v6-eyebrow-dark">08 — Seguridad</p>
            <h2 className="pub-h2 mt-4">
              Seguridad, reserva profesional y <span className="v6-grad">Ley N.º 29733</span>
            </h2>
            <p className="mt-5 text-[16px] leading-[1.7] text-white/80">
              La información del estudio está sujeta a reserva profesional. LexIA limita el acceso a las cuentas autorizadas, separa la
              información por estudio y por perfil, y orienta el tratamiento de datos personales a la Ley N.º 29733.
            </p>
            <Link href="/seguridad" className="v6-btn-white mt-7">
              Ver cómo protegemos la información <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid gap-3" data-reveal>
            {[
              { icon: ShieldCheck, t: "Acceso con cuenta y separación por estudio", d: "Cada estudio trabaja en su propio espacio; solo las cuentas autorizadas acceden." },
              { icon: Users, t: "Permisos por perfil", d: "Socios, abogados y practicantes ven y hacen lo que su perfil permite." },
              { icon: FileText, t: "Documentos que no entrenan modelos públicos", d: "Según la política de privacidad, se usan para asistir a tu equipo." },
              { icon: MessageSquareText, t: "Derechos ARCO", d: "Acceso, rectificación, cancelación y oposición conforme a la Ley N.º 29733." },
            ].map((item) => (
              <li key={item.t} className="flex gap-4 rounded-[18px] border border-white/10 bg-white/[0.04] p-4">
                <item.icon size={20} className="mt-0.5 shrink-0 text-[#E3C3F6]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-[16px] font-bold">{item.t}</h3>
                  <p className="mt-1 text-[14px] leading-[1.6] text-white/72">{item.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 12. FAQ ============ */}
      <FaqSection title="Preguntas frecuentes sobre LexIA y Alexia" faqs={HOME_FAQ} path="/" />

      {/* ============ 13. BLOG ============ */}
      <section className="pub-bg py-16 lg:py-24">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
            <div>
              <p className="v6-eyebrow">Guías</p>
              <h2 className="pub-h2 mt-4">Del blog de LexIA</h2>
            </div>
            <Link href="/blog" className="inline-flex items-center gap-1 font-semibold pub-accent">
              Ver todos los artículos <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-8 grid gap-5 md:grid-cols-3" data-reveal>
            {posts.map((post) => (
              <li key={post.slug}>
                <BlogCard post={post} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ============ 14. CTA ============ */}
      <CtaFinal
        extra={<DemoDialogButton className="v6-btn-white">Solicitar en un minuto</DemoDialogButton>}
      />
    </>
  );
}

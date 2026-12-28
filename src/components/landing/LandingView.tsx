"use client";

import { useState } from "react";
import { DemoRequestDialog } from "@/components/landing/DemoRequestDialog";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, FileText, Menu, Minus, Plus, X } from "lucide-react";
import { AlexiaMark, Logo } from "@/components/brand/Logo";

const CITATIONS = [
  {
    n: "1",
    title: "Cláusula tercera · Plazo",
    meta: "Contrato · Ejemplo · EXP-2026-0142 · pág. 2",
    quote: "«…el plazo vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026…»",
  },
  {
    n: "2",
    title: "Cláusulas cuarta y quinta · Renta",
    meta: "Contrato · Ejemplo · EXP-2026-0142 · págs. 2–3",
    quote: "La cláusula 4.ª fija S/ 8,500 mensuales; la 5.ª consigna US$ 2,300 sin tipo de cambio venta SBS.",
  },
  {
    n: "3",
    title: "Deber de informar sobre datos personales",
    meta: "Norma · Ficha ilustrativa · Ley N.º 29733 · art. 18",
    quote: "El titular tiene derecho a ser informado previa y expresamente sobre la finalidad del tratamiento de sus datos.",
  },
] as const;

const FAQS = [
  {
    q: "¿Alexia sustituye el criterio del abogado?",
    a: "No. Alexia acelera la lectura, el contraste normativo y la detección de inconsistencias, pero cada conclusión muestra su pasaje exacto. Toda modificación o escrito requiere revisión y aprobación humana.",
  },
  {
    q: "¿Cómo compruebo de dónde proviene cada cita?",
    a: "Cada afirmación relevante lleva un marcador numerado [1] [2] [3] vinculado al pasaje literal del contrato, expediente o norma consultada, visible en el panel lateral de fuentes.",
  },
  {
    q: "¿Qué fuentes normativas y de jurisprudencia cubre?",
    a: "LexIA organiza normativa vigente, jurisprudencia de la Corte Suprema y del Tribunal Constitucional, resoluciones de Indecopi y del Tribunal Fiscal, doctrina y la biblioteca del estudio. Cada cita enlaza al pasaje consultado para que puedas verificarla.",
  },
  {
    q: "¿Cómo se protege la confidencialidad de los casos?",
    a: "Sí. El acceso requiere cuenta del estudio y los expedientes se separan por estudio y por perfil. El tratamiento de datos personales se orienta a la Ley N.º 29733 y al secreto profesional, y los documentos se usan solo para asistir al equipo.",
  },
  {
    q: "¿Cómo se contrata para un estudio o gerencia legal?",
    a: "Solicita una demostración desde el formulario de esta página: indica tu nombre, el estudio, tu correo y qué necesitas revisar. Coordinamos contigo el alcance, los accesos por equipo y la incorporación.",
  },
] as const;

export function LandingView() {
  const [activeCite, setActiveCite] = useState<string>("2");
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#F6F1EC] text-[#1B1626]">
      {/* ============ HERO (v6 AGG) ============ */}
      <header className="relative overflow-hidden bg-[#120E1B] pt-6 text-white" id="inicio">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-[center_38%]"
          style={{ backgroundImage: "url('/fotos/hero-ciudad-atardecer.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(18,14,27,0.58) 0%, rgba(18,14,27,0.16) 25%, rgba(18,14,27,0.28) 50%, rgba(24,14,40,0.84) 78%, #120E1B 100%), linear-gradient(90deg, rgba(20,12,32,0.65) 0%, rgba(20,12,32,0.25) 45%, rgba(20,12,32,0) 75%)",
          }}
        />

        {/* Floating dark translucent navbar (v6 AGG) */}
        <div className="relative z-20 mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <nav
            aria-label="Principal"
            className="flex items-center justify-between gap-4 rounded-[18px] border border-white/10 bg-[#16101F]/65 px-4 py-2.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.6)] backdrop-blur-lg sm:pl-5"
          >
            <Link href="/" aria-label="LexIA, inicio" className="shrink-0">
              <Logo force="dark" />
            </Link>

            <div className="hidden items-center gap-6 text-[13.5px] font-medium text-white/80 lg:flex">
              <a href="#alexia" className="transition hover:text-white">Alexia</a>
              <a href="#que-hace" className="transition hover:text-white">Qué hace LexIA</a>
              <a href="#fuentes" className="transition hover:text-white">Fuentes verificables</a>
              <a href="#seguridad" className="transition hover:text-white">Seguridad</a>
              <a href="#preguntas" className="transition hover:text-white">Preguntas</a>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/login" className="hidden text-[13.5px] font-semibold text-white/90 hover:text-white sm:inline">
                Acceder
              </Link>
              <Link href="/inicio" className="v6-btn-violet !py-2 !pl-4 !pr-2.5 text-[13px]">
                <span className="hidden sm:inline">Probar plataforma</span>
                <span className="sm:hidden">Probar</span>
                <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                  <ArrowUpRight size={13} />
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenu((v) => !v)}
                aria-label={mobileMenu ? "Cerrar menú" : "Abrir menú"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-white lg:hidden"
              >
                {mobileMenu ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </nav>

          {mobileMenu && (
            <div className="mt-2 rounded-[16px] border border-white/12 bg-[#16101F]/95 p-5 backdrop-blur-lg lg:hidden">
              <div className="flex flex-col gap-3 text-[14px] text-white/85">
                <a href="#alexia" onClick={() => setMobileMenu(false)}>Alexia</a>
                <a href="#que-hace" onClick={() => setMobileMenu(false)}>Qué hace LexIA</a>
                <a href="#fuentes" onClick={() => setMobileMenu(false)}>Fuentes verificables</a>
                <a href="#seguridad" onClick={() => setMobileMenu(false)}>Seguridad</a>
                <a href="#preguntas" onClick={() => setMobileMenu(false)}>Preguntas</a>
                <Link href="/login" className="border-t border-white/10 pt-3 font-semibold text-white">
                  Acceder al estudio →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Hero grid */}
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 pb-12 pt-14 sm:px-6 lg:px-10 lg:pb-16 lg:pt-20">
          <div className="grid gap-10 lg:grid-cols-[1.45fr_0.85fr] lg:items-end lg:gap-12">
            <div>
              <span className="inline-flex items-center gap-2.5 rounded-full border border-white/18 bg-white/10 px-4 py-1.5 text-[13px] font-medium text-white/95 backdrop-blur-md">
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[#1B1626]"
                  style={{ background: "linear-gradient(100deg, #FFC49A 0%, #F49AB6 48%, #B98AF0 100%)" }}
                >
                  <Check size={10} strokeWidth={3} />
                </span>
                Inteligencia jurídica para estudios corporativos
              </span>

              <h1 className="mt-6 font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.045em] text-white sm:text-[64px] lg:text-[80px]">
                Criterio jurídico
                <br />
                con <span className="v6-grad">fuentes que</span>
                <br />
                <span className="v6-grad">puedes verificar.</span>
              </h1>

              <p className="mt-6 max-w-[540px] text-[16.5px] leading-[1.65] text-white/88">
                <strong className="font-semibold text-white">
                  Analiza contratos, contrasta normativa vigente y trabaja tus expedientes junto a Alexia
                </strong>
                , la asistente jurídica de LexIA. Cada observación enlaza al pasaje exacto del documento, para que la decisión siempre sea tuya.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setDemoOpen(true)} className="v6-btn-violet">
                  <span>Solicitar demostración</span>
                  <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                    <ArrowRight size={13} />
                  </span>
                </button>
                <Link
                  href="/inicio"
                  className="inline-flex items-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.06] px-5 py-3 font-display text-[14px] font-bold text-white backdrop-blur-sm transition hover:bg-white/[0.14]"
                >
                  Recorrer la plataforma
                </Link>
              </div>

              <div className="mt-7 flex items-center gap-3 text-[13px] text-white/80">
                <AlexiaMark size="sm" />
                <span>Trabaja directamente con Alexia sobre los documentos de cada caso.</span>
              </div>
            </div>

            {/* Right glass cards (v6 AGG) */}
            <aside aria-label="Empieza aquí" className="space-y-3">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">
                Empieza aquí
              </p>
              <Link
                href="/chat"
                className="group flex items-start gap-3.5 rounded-[18px] border border-white/15 bg-[#16101F]/65 p-4 backdrop-blur-md transition hover:border-[#B98AF0]/50 hover:bg-[#1B1626]/80"
              >
                <AlexiaMark size="md" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold text-white">Quiero consultar con Alexia</p>
                  <p className="mt-1 text-[13px] leading-[1.5] text-white/75">
                    Revisión de contratos, dudas normativas y borradores con las fuentes a la vista.
                  </p>
                </div>
                <ArrowUpRight size={16} className="mt-1 shrink-0 text-white/60 transition group-hover:text-white" />
              </Link>
              <Link
                href="/revisor"
                className="group flex items-start gap-3.5 rounded-[18px] border border-white/15 bg-[#16101F]/65 p-4 backdrop-blur-md transition hover:border-[#B98AF0]/50 hover:bg-[#1B1626]/80"
              >
                <span className="mt-0.5 inline-grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-white/15 bg-white/10 text-[#FFC49A]">
                  <FileText size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold text-white">Quiero revisar un contrato</p>
                  <p className="mt-1 text-[13px] leading-[1.5] text-white/75">
                    Detecta incongruencias, plazos invertidos y riesgos con propuestas en redline.
                  </p>
                </div>
                <ArrowUpRight size={16} className="mt-1 shrink-0 text-white/60 transition group-hover:text-white" />
              </Link>
            </aside>
          </div>

          {/* Bottom 3 principles with gradient titles */}
          <div className="mt-14 grid gap-6 border-t border-white/12 pt-8 sm:grid-cols-3">
            {[
              { t: "Citas enlazadas", d: "Cada observación señala la cláusula, página o artículo del que proviene." },
              { t: "Reserva profesional", d: "Pensada para respetar el secreto profesional del estudio y de sus clientes." },
              { t: "Supervisión humana", d: "Alexia propone y fundamenta; nada cambia ni sale del estudio sin tu aprobación." },
            ].map((item) => (
              <div key={item.t}>
                <p className="v6-grad font-display text-[20px] font-extrabold tracking-[-0.02em]">{item.t}</p>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-white/75">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Sources strip */}
      <section className="border-b border-[#1B1626]/8 bg-[#F6F1EC]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#665F72]">
            Pensada para consultar
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[14px] font-medium text-[#4A4356]">
            <span>Código Civil</span>
            <span>Corte Suprema</span>
            <span>Tribunal Constitucional</span>
            <span>Ley N.º 29733</span>
            <span>Indecopi</span>
            <span>Tribunal Fiscal</span>
            <span className="text-[12px] text-[#5B2BC4]">Fuentes peruanas con cita al pasaje exacto</span>
          </div>
        </div>
      </section>

      {/* ============ 01 · QUÉ HACE LEXIA ============ */}
      <section id="que-hace" className="bg-[#F6F1EC] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <span className="v6-eyebrow">01 — Qué hace LexIA</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#1B1626] sm:text-[46px]">
                Inteligencia jurídica hecha por y para{" "}
                <span className="v6-grad">quienes ejercen el derecho.</span>
              </h2>
            </div>
            <div>
              <p className="text-[15px] leading-[1.65] text-[#4A4356]">
                Las herramientas esenciales de tu práctica corporativa reunidas en un solo entorno: conversación con Alexia, revisor de contratos, jurisprudencia, biblioteca, analytics y expedientes ordenados por caso.
              </p>
              <Link
                href="/inicio"
                className="mt-3 inline-flex items-center gap-1.5 border-b-2 border-[#1B1626] pb-0.5 font-display text-[14px] font-bold text-[#1B1626]"
              >
                Recorrer la plataforma <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {/* Tall warm photo card */}
            <div className="relative min-h-[340px] overflow-hidden rounded-[22px] bg-[#120E1B] lg:row-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/fotos/profesional-oficina.jpg"
                alt="Abogado trabajando en estudio jurídico"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(180deg, transparent 35%, rgba(18,14,27,0.9) 100%)",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                <p className="font-display text-[22px] font-bold leading-[1.2] tracking-[-0.025em]">
                  Cada expediente con sus documentos, notas y fuentes en un mismo lugar.
                </p>
                <p className="mt-2 text-[13.5px] text-white/80">
                  Retoma cada asunto exactamente donde lo dejaste.
                </p>
              </div>
            </div>

            {/* Dark purple card */}
            <div
              className="relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-[20px] p-7 text-white"
              style={{ background: "linear-gradient(150deg, #1E1729 0%, #2A1E3D 60%, #3A2550 100%)" }}
            >
              <p className="v6-grad font-display text-[44px] font-extrabold leading-none tracking-[-0.04em]">
                [1] [2] [3]
              </p>
              <div className="mt-6">
                <h3 className="font-display text-[20px] font-bold text-white">
                  Respuestas respaldadas en el documento
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-white/75">
                  Cada afirmación enlaza a la cláusula, página o artículo citado, sin obligarte a verificar a ciegas.
                </p>
              </div>
            </div>

            {/* White card */}
            <div className="v6-card flex min-h-[240px] flex-col justify-between p-7">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#665F72]">
                Contratos
              </span>
              <div className="mt-6">
                <h3 className="font-display text-[20px] font-bold text-[#1B1626]">
                  Revisión contractual comparativa
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4356]">
                  Detecta contradicciones de plazo, moneda y obligaciones y muestra el texto original junto a la alternativa sugerida.
                </p>
              </div>
            </div>

            {/* White card 2 */}
            <div className="v6-card flex min-h-[240px] flex-col justify-between p-7">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#665F72]">
                Expedientes
              </span>
              <div className="mt-6">
                <h3 className="font-display text-[20px] font-bold text-[#1B1626]">
                  Organización natural por caso
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4356]">
                  Documentos, notas, fuentes y plazos del expediente permanecen juntos, con cambio rápido de contexto.
                </p>
              </div>
            </div>

            {/* Warm violet-peach gradient card */}
            <div
              className="flex min-h-[240px] flex-col justify-between rounded-[20px] p-7 text-white"
              style={{ background: "linear-gradient(150deg, #7B45EA 0%, #B557C9 48%, #F2A08A 100%)" }}
            >
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/80">
                Criterio
              </span>
              <div className="mt-6">
                <h3 className="font-display text-[22px] font-extrabold leading-[1.2] text-white">
                  El criterio siempre es del abogado.
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-white/90">
                  Alexia sugiere, compara y documenta; ningún cambio entra al escrito sin tu aprobación expresa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 02 · CÓMO FUNCIONA (Lavanda) ============ */}
      <section className="bg-[#F1ECF4] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <span className="v6-eyebrow">02 — Cómo funciona</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#1B1626] sm:text-[44px]">
                De la consulta al escrito, <span className="v6-grad">con cada paso a la vista.</span>
              </h2>
            </div>
            <p className="text-[15px] leading-[1.6] text-[#4A4356]">
              Un flujo claro que preserva la confianza de poder verificar cada cita. Sin cajas negras: paso a paso.
            </p>
          </div>

          <div className="relative mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-8 right-8 top-5 hidden h-[2px] lg:block"
              style={{ background: "linear-gradient(90deg, #7C4DF0 0%, #C77BD6 40%, #F49AB6 70%, #FFC49A 100%)" }}
            />
            {[
              { n: "01", t: "Abre el expediente", d: "Reúne los documentos del caso y trabaja sobre versiones actualizadas." },
              { n: "02", t: "Consulta a Alexia", d: "Pide una revisión, un contraste de normativa o un borrador en lenguaje natural." },
              { n: "03", t: "Verifica cada cita", d: "Al pulsar [1] [2] [3], el panel de fuentes resalta el fragmento literal del documento." },
              { n: "04", t: "Tú decides", d: "Las sugerencias llegan como redline comparativo; nada se incorpora sin tu aprobación." },
            ].map((step) => (
              <div key={step.n} className="relative">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#1B1626] font-display text-[13px] font-extrabold text-white">
                  {step.n}
                </span>
                <h3 className="mt-5 font-display text-[18px] font-bold text-[#1B1626]">{step.t}</h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#4A4356]">{step.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ 03 · CONOCE A ALEXIA (Azul noche) ============ */}
      <section id="alexia" className="bg-[#120E1B] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.15fr] lg:items-start">
            <div>
              <span className="v6-eyebrow-dark">03 — Conoce a Alexia</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-white sm:text-[44px]">
                Tu compañera de análisis, <span className="v6-grad">con criterio trazable.</span>
              </h2>
              <div className="mt-6 flex items-center gap-3.5">
                <AlexiaMark size="lg" />
                <div>
                  <p className="font-display text-[16px] font-bold text-white">Alexia</p>
                  <p className="text-[13px] text-white/65">Asistente jurídica de LexIA</p>
                </div>
              </div>
              <p className="mt-5 text-[15px] leading-[1.65] text-white/80">
                Más que una conversación: Alexia lee el expediente, cruza fuentes, señala hallazgos con su pasaje exacto y prepara propuestas que solo se aplican cuando tú las apruebas.
              </p>
              <ul className="mt-6 space-y-2.5 text-[14px] text-white/75">
                <li>• Cada observación incluye la referencia exacta a su fuente o cláusula.</li>
                <li>• Integra comparaciones texto actual vs. sugerencia lista para redline.</li>
                <li>• Trabaja por caso, sin perder contexto entre sesiones ni documentos.</li>
              </ul>
              <div className="mt-8">
                <Link href="/chat" className="v6-btn-violet">
                  <span>Abrir conversación con Alexia</span>
                  <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                    <ArrowRight size={13} />
                  </span>
                </Link>
              </div>
            </div>

            {/* Interactive Alexia conversation preview */}
            <div className="overflow-hidden rounded-[20px] border border-white/12 bg-[#1B1626]">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <AlexiaMark size="xs" />
                  <span className="font-display text-[13.5px] font-bold text-white">Alexia · EXP-2026-0142</span>
                </div>
                <span className="rounded-[8px] border border-white/15 px-2.5 py-0.5 text-[11px] text-white/70">
                  Ejemplo interactivo
                </span>
              </div>

              <div className="grid divide-y divide-white/10 md:grid-cols-[1.15fr_0.85fr] md:divide-x md:divide-y-0">
                <div className="space-y-4 p-5 text-[13.5px] leading-[1.6]">
                  <div className="rounded-[14px] bg-[#120E1B] p-4 text-white/90">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Consulta · Ejemplo</p>
                    <p className="mt-1">Revisa el contrato de arrendamiento EXP-2026-0142 y dime qué corregir antes de firma.</p>
                  </div>

                  <div className="space-y-2.5 text-white/85">
                    <p className="text-[12px] text-white/55">Pulsa una cita [1] [2] [3] para ver su respaldo:</p>
                    <p>
                      <strong className="font-semibold text-white">1. Plazo invertido:</strong> la fecha de término antecede al inicio{" "}
                      <button
                        type="button"
                        onClick={() => setActiveCite("1")}
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] px-1.5 font-display text-[11px] font-bold ${activeCite === "1" ? "bg-[#7C4DF0] text-white" : "bg-white/15 text-[#FFC49A]"}`}
                      >
                        1
                      </button>
                      .
                    </p>
                    <p>
                      <strong className="font-semibold text-white">2. Cruce de moneda:</strong> renta en S/ 8,500 y US$ 2,300 sin regla SBS{" "}
                      <button
                        type="button"
                        onClick={() => setActiveCite("2")}
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] px-1.5 font-display text-[11px] font-bold ${activeCite === "2" ? "bg-[#7C4DF0] text-white" : "bg-white/15 text-[#FFC49A]"}`}
                      >
                        2
                      </button>
                      .
                    </p>
                    <p>
                      <strong className="font-semibold text-white">3. Protección de datos:</strong> omite cláusula informativa art. 18 Ley N.º 29733{" "}
                      <button
                        type="button"
                        onClick={() => setActiveCite("3")}
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] px-1.5 font-display text-[11px] font-bold ${activeCite === "3" ? "bg-[#7C4DF0] text-white" : "bg-white/15 text-[#FFC49A]"}`}
                      >
                        3
                      </button>
                      .
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 bg-[#120E1B]/55 p-4">
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-white/60">
                    Fuentes citadas · 3 enlazadas
                  </p>
                  {CITATIONS.map((c) => {
                    const selected = activeCite === c.n;
                    return (
                      <button
                        key={c.n}
                        type="button"
                        onClick={() => setActiveCite(c.n)}
                        className={`block w-full rounded-[14px] border p-3.5 text-left transition ${selected ? "border-[#B98AF0] bg-[#251C33]" : "border-white/10 bg-[#1B1626] hover:border-white/25"}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] bg-[#7C4DF0] font-display text-[11px] font-bold text-white">
                            {c.n}
                          </span>
                          <span className="font-display text-[12.5px] font-bold text-white">{c.title}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-white/55">{c.meta}</p>
                        <p className="mt-1.5 text-[12px] leading-[1.5] text-white/85">{c.quote}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 04 · FUENTES VERIFICABLES ============ */}
      <section id="fuentes" className="bg-[#F6F1EC] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="v6-card p-6 sm:p-8">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#665F72]">
                Extracto ilustrativo · Revisor contractual
              </p>
              <div className="mt-5 space-y-3.5 text-[14px] leading-[1.68] text-[#1B1626]">
                <p>
                  <strong className="font-semibold">CUARTA. RENTA.-</strong> La renta mensual pactada asciende a S/ 8,500 (ocho mil quinientos soles), pagaderos dentro de los cinco primeros días hábiles.
                </p>
                <p>
                  <strong className="font-semibold">QUINTA. FORMA DE PAGO.-</strong>{" "}
                  <span className="rounded-[4px] bg-[#FCECEE] px-1 underline decoration-[#C93549]">
                    La renta mensual asciende a US$ 2,300
                  </span>
                  , mediante transferencia bancaria a la cuenta que designe el arrendador.
                </p>
                <p>
                  <strong className="font-semibold">SEXTA. DATOS PERSONALES.-</strong>{" "}
                  <span className="rounded-[4px] bg-[#FDF3E3] px-1 underline decoration-[#C27B24]">
                    [Cláusula informativa art. 18 Ley N.º 29733 omitida]
                  </span>
                </p>
              </div>
              <div className="mt-6 rounded-[14px] border border-[#6D3BE6]/20 bg-[#F1ECF4] p-4 text-[13px] text-[#4A4356]">
                <p className="font-display font-bold text-[#5B2BC4]">Cita vinculada · Ley N.º 29733, art. 18</p>
                <p className="mt-1">
                  El deber informativo exige precisar finalidad, destinatarios y derechos ARCO antes de recopilar datos personales.
                </p>
              </div>
            </div>

            <div>
              <span className="v6-eyebrow">04 — Fuentes verificables</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#1B1626] sm:text-[42px]">
                Transparencia completa,{" "}
                <span className="v6-grad">de la consulta al escrito final.</span>
              </h2>
              <p className="mt-4 text-[15px] leading-[1.65] text-[#4A4356]">
                Cada observación de Alexia muestra su origen exacto. Tú compruebas el pasaje literal antes de incorporarlo a un contrato o informe.
              </p>
              <div className="mt-6 space-y-4">
                {[
                  { n: "01", t: "Lectura anclada al expediente", d: "Alexia trabaja sobre los documentos del caso y sus versiones." },
                  { n: "02", t: "Cada afirmación remite al origen", d: "Las citas numeradas abren el fragmento literal sin cambiar de pantalla." },
                  { n: "03", t: "Aprobación explícita del abogado", d: "Las propuestas de redline requieren aceptación expresa antes de aplicarse." },
                ].map((item) => (
                  <div key={item.n} className="flex gap-4 rounded-[16px] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(27,22,38,0.25)]">
                    <span className="font-display text-[13px] font-extrabold text-[#6D3BE6]">{item.n}</span>
                    <div>
                      <p className="font-display text-[15px] font-bold text-[#1B1626]">{item.t}</p>
                      <p className="mt-0.5 text-[13.5px] text-[#4A4356]">{item.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 05 · SEGURIDAD Y RESERVA (Azul noche) ============ */}
      <section id="seguridad" className="bg-[#120E1B] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="relative min-h-[320px] overflow-hidden rounded-[22px] bg-[#1B1626]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/fotos/reunion-ventana.jpg"
                alt="Equipo legal revisando expediente en sala de reuniones"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(180deg, transparent 45%, rgba(18,14,27,0.92) 100%)",
                }}
              />
              <p className="absolute inset-x-0 bottom-0 p-6 text-[13px] text-white/85">
                Reserva profesional · La privacidad del cliente es una exigencia básica de la práctica jurídica.
              </p>
            </div>

            <div>
              <span className="v6-eyebrow-dark">05 — Seguridad y reserva</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-white sm:text-[42px]">
                Construida respetando <span className="v6-grad">la reserva del estudio.</span>
              </h2>
              <div className="mt-8 space-y-4">
                {[
                  {
                    n: "01",
                    t: "Entornos aislados por estudio",
                    d: "Separación lógica de expedientes, permisos por perfil y control de acceso con sesión autenticada.",
                  },
                  {
                    n: "02",
                    t: "Alineada a la Ley N.º 29733",
                    d: "Diseño orientado a los principios de proporcionalidad, finalidad y seguridad en el tratamiento de datos personales.",
                  },
                  {
                    n: "03",
                    t: "No entrenamiento con tus casos",
                    d: "Los documentos del estudio se destinan únicamente a asistir al equipo y no se usan para entrenar modelos públicos.",
                  },
                ].map((item) => (
                  <div key={item.n} className="flex gap-4 rounded-[16px] border border-white/10 bg-[#1B1626] p-4">
                    <span className="font-display text-[13px] font-extrabold text-[#FFC49A]">{item.n}</span>
                    <div>
                      <p className="font-display text-[15px] font-bold text-white">{item.t}</p>
                      <p className="mt-1 text-[13.5px] leading-[1.55] text-white/75">{item.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 06 · MÓDULOS (Crema 2) ============ */}
      <section className="bg-[#EFE8E1] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <span className="v6-eyebrow">06 — Plataforma integrada</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#1B1626] sm:text-[42px]">
                Un solo entorno para <span className="v6-grad">el trabajo diario del estudio.</span>
              </h2>
            </div>
            <p className="text-[15px] leading-[1.6] text-[#4A4356]">
              Explora la plataforma completa: conversación con Alexia, revisor contractual, base de datos avanzada, asistente documental, biblioteca virtual, analytics y agenda.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <Link
              href="/revisor"
              className="group relative min-h-[320px] overflow-hidden rounded-[22px] bg-[#120E1B] lg:row-span-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/fotos/equipo-reunion.jpg"
                alt="Equipo revisando contratos"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(180deg, transparent 40%, rgba(18,14,27,0.92) 100%)",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC49A]">
                  Revisor y redline
                </p>
                <p className="mt-1.5 font-display text-[22px] font-bold">
                  Revisión contractual con control de cambios
                </p>
                <p className="mt-1 text-[13.5px] text-white/80">
                  Hallazgos por severidad, texto comparado y exportación a Word con un clic.
                </p>
              </div>
            </Link>

            <Link href="/jurisprudencia" className="v6-card group flex flex-col justify-between p-7 transition hover:border-[#6D3BE6]/35">
              <div className="flex items-center justify-between font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#6D3BE6]">
                <span>Base de datos y biblioteca</span>
                <ArrowUpRight size={16} />
              </div>
              <div className="mt-6">
                <h3 className="font-display text-[20px] font-bold text-[#1B1626]">
                  Jurisprudencia, normas y doctrina
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[#4A4356]">
                  Búsqueda con operadores lógicos, filtros por materia, sentido del fallo, analytics y biblioteca virtual con lector anotado.
                </p>
              </div>
            </Link>

            <Link
              href="/asistente-documental"
              className="group flex flex-col justify-between rounded-[20px] bg-[#1B1626] p-7 text-white transition hover:bg-[#251C33]"
            >
              <div className="flex items-center justify-between font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#FFC49A]">
                <span>Gestión y documentos</span>
                <ArrowUpRight size={16} />
              </div>
              <div className="mt-6">
                <h3 className="font-display text-[20px] font-bold text-white">
                  Asistente documental, expedientes y agenda
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-white/75">
                  Resume documentos, compara versiones cláusula a cláusula y coordina plazos con exportación a Google Calendar y Outlook.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ============ 07 · PREGUNTAS ============ */}
      <section id="preguntas" className="bg-[#F6F1EC] py-16 lg:py-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <span className="v6-eyebrow">07 — Preguntas frecuentes</span>
              <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.035em] text-[#1B1626] sm:text-[40px]">
                Preguntas sobre <span className="v6-grad">LexIA y Alexia.</span>
              </h2>
              <div id="contacto" className="v6-card mt-6 p-6">
                <p className="font-display text-[15px] font-bold text-[#1B1626]">
                  ¿Quieres revisarlo con casos de tu estudio?
                </p>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#4A4356]">
                  Completa el formulario de demostración con tu equipo jurídico. LexIA está disponible en glosa.inoo.pe.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setDemoOpen(true)} className="v6-btn-violet">
                    <span>Solicitar demostración</span>
                    <ArrowRight size={14} />
                  </button>
                  <Link href="/login" className="inline-flex items-center rounded-[12px] border border-[#E4DCD3] px-4 py-3 text-[14px] font-bold">
                    <span>Ingresar a demostración</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q} className="v6-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-[15.5px] font-bold text-[#1B1626]"
                    >
                      <span>{item.q}</span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#F1ECF4] text-[#5B2BC4]">
                        {open ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                    {open && (
                      <p className="px-6 pb-5 text-[14px] leading-[1.65] text-[#4A4356]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============ CTA DE CIERRE ============ */}
      <section className="bg-[#F6F1EC] pb-16">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-[24px] bg-[#120E1B] p-8 text-white sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45"
              style={{ backgroundImage: "url('/fotos/ciudad-anochecer.jpg')" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(100deg, rgba(18,14,27,0.92) 0%, rgba(37,28,51,0.82) 60%, rgba(109,59,230,0.45) 100%)",
              }}
            />
            <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <span className="v6-eyebrow-dark">Entorno demostrativo</span>
                <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.035em] text-white sm:text-[42px]">
                  Recorre LexIA y conversa con <span className="v6-grad">Alexia.</span>
                </h2>
                <p className="mt-3 max-w-[520px] text-[15px] leading-[1.6] text-white/80">
                  Explora la plataforma completa con expedientes ilustrativos, revisión contractual en redline y consulta de jurisprudencia.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Link href="/inicio" className="v6-btn-white w-full justify-between !px-5 !py-3.5">
                  <span>Abrir plataforma ilustrativa</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-between rounded-[12px] border border-white/25 bg-white/[0.08] px-5 py-3.5 font-display text-[14px] font-bold text-white backdrop-blur-sm transition hover:bg-white/[0.16]"
                >
                  <span>Ir al acceso corporativo</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="bg-[#120E1B] text-white">
        <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 lg:px-10">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Logo force="dark" />
              <p className="mt-4 text-[13.5px] leading-[1.6] text-white/65">
                Plataforma de inteligencia jurídica para estudios corporativos. Alexia usa IA y puede cometer errores; contrasta siempre con la fuente citada.
              </p>
            </div>
            <div>
              <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Plataforma</h4>
              <ul className="mt-3.5 space-y-2 text-[13.5px] text-white/80">
                <li><Link href="/inicio" className="hover:text-white">Inicio y expedientes</Link></li>
                <li><Link href="/chat" className="hover:text-white">Alexia · Conversación</Link></li>
                <li><Link href="/revisor" className="hover:text-white">Revisor y redline</Link></li>
                <li><Link href="/jurisprudencia" className="hover:text-white">Jurisprudencia y normas</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Producto</h4>
              <ul className="mt-3.5 space-y-2 text-[13.5px] text-white/80">
                <li><a href="#alexia" className="hover:text-white">Conoce a Alexia</a></li>
                <li><a href="#fuentes" className="hover:text-white">Fuentes verificables</a></li>
                <li><a href="#seguridad" className="hover:text-white">Seguridad y Ley 29733</a></li>
                <li><Link href="/login" className="hover:text-white">Acceso corporativo</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Contacto</h4>
              <ul className="mt-3.5 space-y-2 text-[13.5px] text-white/65">
                <li><button type="button" onClick={() => setDemoOpen(true)} className="hover:text-white">Solicitar demostración</button></li>
                <li>Lima, Perú</li>
                <li><Link href="/privacidad" className="hover:text-white">Política de privacidad</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-[12px] text-white/55 sm:flex-row">
            <span>© 2026 LexIA · Inteligencia jurídica con fuentes verificables</span>
            <span>Expedientes y datos mostrados únicamente con fines ilustrativos</span>
          </div>

          <div className="mt-10 flex items-end justify-between border-t border-white/10 pt-8" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/lexia-logo-claro.svg" alt="" className="h-12 w-auto opacity-30 sm:h-16" />
            <div className="hidden gap-6 font-display text-[11.5px] font-bold uppercase tracking-[0.12em] text-white/45 sm:flex">
              <span>LexIA</span>
              <span>Alexia · Asistente jurídica</span>
              <span>2026</span>
            </div>
          </div>
        </div>
      </footer>
      <DemoRequestDialog open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  );
}

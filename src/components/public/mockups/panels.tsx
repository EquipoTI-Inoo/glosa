"use client";

import { useState, type ReactNode } from "react";
import {
  AlarmClock,
  Bold,
  CalendarDays,
  Check,
  Download,
  FileText,
  Filter,
  Italic,
  List,
  Search,
  Sparkles,
  Underline,
} from "lucide-react";
import { Face } from "@/components/equipo/AgentAvatar";
import { cn } from "@/lib/cn";
import { AGENT_STEPS } from "@/lib/public/agent-steps";

/** Marco de ventana de aplicación para los mockups (datos ilustrativos). */
export function AppFrame({ title, children, className, right }: { title: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={cn("flex h-full flex-col overflow-hidden rounded-[18px] border border-[#1B1626]/10 bg-[#FBF8F4] text-[#1B1626] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.6)]", className)}>
      <div className="flex items-center gap-3 border-b border-[#1B1626]/8 bg-white px-4 py-2.5">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F49AB6]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFC49A]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#B98AF0]" />
        </span>
        <span className="min-w-0 flex-1 truncate font-display text-[12.5px] font-bold text-[#4A4356]">{title}</span>
        {right}
        <Badge />
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

function Badge() {
  return (
    <span className="rounded-[6px] border border-[#EED0A2] bg-[#FDF3E3] px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-[0.1em] text-[#8A5210]">
      Ejemplo
    </span>
  );
}

export function CiteChip({ n, active, onClick }: { n: number; active?: boolean; onClick?: () => void }) {
  const cls = cn(
    "mx-0.5 inline-flex h-[19px] min-w-[22px] items-center justify-center rounded-[6px] px-1 font-mono text-[11px] font-semibold align-[1px] transition",
    active ? "bg-[#6D3BE6] text-white" : "bg-[#F1ECF4] text-[#5B2BC4]",
  );
  if (!onClick) return <span className={cls}>[{n}]</span>;
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={active} aria-label={`Ver fuente ${n}`}>
      [{n}]
    </button>
  );
}

const SOURCES = [
  { n: 1, title: "Cláusula tercera · Plazo", meta: "Contrato de arrendamiento · pág. 2", quote: "«…el plazo vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026…»" },
  { n: 2, title: "Cláusulas cuarta y quinta · Renta", meta: "Contrato de arrendamiento · págs. 2–3", quote: "La 4.ª fija S/ 8,500 mensuales; la 5.ª consigna US$ 2,300 sin tipo de cambio." },
  { n: 3, title: "Ley N.º 29733 · Deber de informar", meta: "Ficha normativa ilustrativa", quote: "El titular debe ser informado de la finalidad del tratamiento de sus datos personales." },
];

export function AlexiaPanel() {
  const [active, setActive] = useState(2);
  const source = SOURCES.find((s) => s.n === active)!;
  return (
    <AppFrame title="Alexia · Conversación · Arrendamiento local comercial">
      <div className="grid h-full md:grid-cols-[1.35fr_1fr]">
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="ml-auto max-w-[85%] rounded-[14px] rounded-tr-[4px] bg-[#1B1626] px-3.5 py-2.5 text-[13px] leading-[1.55] text-white">
            Revisa el contrato y dime qué inconsistencias ves antes de enviarlo al cliente.
          </div>
          <div className="flex gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/alexia-marca.svg" alt="" className="h-7 w-7 shrink-0 rounded-[8px]" />
            <div className="rounded-[14px] rounded-tl-[4px] border border-[#1B1626]/8 bg-white px-3.5 py-3 text-[13px] leading-[1.65]">
              <p>Encontré tres puntos para revisar:</p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>El plazo termina antes de empezar <CiteChip n={1} active={active === 1} onClick={() => setActive(1)} />.</li>
                <li>La renta aparece en soles y en dólares sin tipo de cambio <CiteChip n={2} active={active === 2} onClick={() => setActive(2)} />.</li>
                <li>Falta informar la finalidad del tratamiento de datos <CiteChip n={3} active={active === 3} onClick={() => setActive(3)} />.</li>
              </ol>
              <p className="mt-2 text-[12px] text-[#665F72]">Propuesta lista para tu revisión. Nada se aplica sin tu aprobación.</p>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-[12px] border border-[#1B1626]/10 bg-white px-3 py-2 text-[12.5px] text-[#665F72]">
            <Sparkles size={14} className="text-[#6D3BE6]" aria-hidden="true" />
            Pregunta a Alexia sobre este expediente…
          </div>
        </div>
        <aside className="hidden border-l border-[#1B1626]/8 bg-white p-4 md:block" aria-label="Panel de fuentes">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#665F72]">Fuentes citadas</p>
          <ul className="mt-3 space-y-2">
            {SOURCES.map((s) => (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => setActive(s.n)}
                  className={cn(
                    "w-full rounded-[12px] border p-2.5 text-left transition",
                    active === s.n ? "border-[#6D3BE6]/50 bg-[#F1ECF4]" : "border-[#1B1626]/8 hover:bg-[#FBF8F4]",
                  )}
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold">
                    <CiteChip n={s.n} active={active === s.n} /> {s.title}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] text-[#665F72]">{s.meta}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-[12px] border-l-[3px] border-[#6D3BE6] bg-[#FBF8F4] p-3 font-mono text-[11.5px] leading-[1.6] text-[#1B1626]">
            {source.quote}
          </div>
        </aside>
      </div>
    </AppFrame>
  );
}

const FINDINGS = [
  { risk: "Alta", cls: "badge-risk badge-risk-high", clause: "Cláusula 3.ª · Plazo", text: "La fecha de término es anterior a la de inicio." },
  { risk: "Alta", cls: "badge-risk badge-risk-high", clause: "Cláusulas 4.ª y 5.ª · Renta", text: "Monto en dos monedas sin tipo de cambio." },
  { risk: "Media", cls: "badge-risk badge-risk-medium", clause: "Cláusula 9.ª · Datos", text: "No informa la finalidad del tratamiento." },
  { risk: "Baja", cls: "badge-risk badge-risk-low", clause: "Cláusula 12.ª · Remisión", text: "Remite a un anexo que no existe." },
];

export function ReviewerPanel() {
  const [accepted, setAccepted] = useState(false);
  return (
    <AppFrame title="Revisor y redline · Contrato de arrendamiento.docx">
      <div className="grid h-full md:grid-cols-[0.9fr_1.1fr]">
        <div className="border-b border-[#1B1626]/8 p-4 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between">
            <p className="font-display text-[13px] font-bold">Hallazgos</p>
            <p className="text-[11.5px] text-[#665F72]">4 · ordenados por severidad</p>
          </div>
          <ul className="mt-3 space-y-2">
            {FINDINGS.map((f, i) => (
              <li key={f.clause} className={cn("rounded-[12px] border border-[#1B1626]/8 bg-white p-2.5", i === 0 && "ring-2 ring-[#6D3BE6]/35", i > 1 && "hidden sm:block")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold">{f.clause}</span>
                  <span className={f.cls}>{f.risk}</span>
                </div>
                <p className="mt-1 text-[12px] leading-[1.5] text-[#4A4356]">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col p-4">
          <p className="font-display text-[13px] font-bold">Cláusula tercera · Plazo</p>
          <div className="mt-3 rounded-[12px] border border-[#1B1626]/8 bg-white p-3 font-mono text-[12px] leading-[1.75]">
            El arrendamiento tiene un plazo de un año, que{" "}
            {accepted ? (
              <span className="redline-ins">se inicia el 1 de marzo de 2026 y vence el 28 de febrero de 2027</span>
            ) : (
              <>
                <span className="redline-del">vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026</span>{" "}
                <span className="redline-ins">se inicia el 1 de marzo de 2026 y vence el 28 de febrero de 2027</span>
              </>
            )}
            .
          </div>
          <p className="mt-2 text-[11.5px] text-[#665F72]">Tachado: texto original · Subrayado: alternativa sugerida.</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => setAccepted((v) => !v)}
              className={cn("inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 font-display text-[12.5px] font-bold", accepted ? "bg-[#E9F5EE] text-[#256347]" : "bg-[#6D3BE6] text-white")}
            >
              <Check size={14} aria-hidden="true" /> {accepted ? "Cambio aceptado · Deshacer" : "Aceptar cambio"}
            </button>
            <span className="rounded-[10px] border border-[#1B1626]/12 px-3 py-2 text-[12.5px]">Editar</span>
            <span className="rounded-[10px] border border-[#1B1626]/12 px-3 py-2 text-[12.5px]">Descartar</span>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

export function DrafterPanel() {
  return (
    <AppFrame
      title="Redactor · Carta notarial de requerimiento de pago"
      right={
        <span className="hidden items-center gap-1 rounded-[8px] bg-[#6D3BE6] px-2 py-1 font-display text-[11px] font-bold text-white sm:inline-flex">
          <Download size={12} aria-hidden="true" /> Exportar .docx
        </span>
      }
    >
      <div className="flex h-full flex-col bg-[#EFE8E1]">
        <div className="flex items-center gap-1 border-b border-[#1B1626]/8 bg-white px-3 py-1.5 text-[#4A4356]" aria-hidden="true">
          <span className="rounded px-1.5 py-0.5 text-[11.5px]">Inter</span>
          <span className="rounded px-1.5 py-0.5 text-[11.5px]">11</span>
          <span className="mx-1 h-4 w-px bg-[#1B1626]/10" />
          <Bold size={14} className="mx-1" />
          <Italic size={14} className="mx-1" />
          <Underline size={14} className="mx-1" />
          <List size={14} className="mx-1" />
          <span className="ml-auto hidden text-[11px] text-[#665F72] sm:inline">Plantilla peruana · Guardado</span>
        </div>
        <div className="flex min-h-0 flex-1 justify-center overflow-hidden px-3 pt-4">
          <div className="w-full max-w-[520px] rounded-t-[10px] bg-white px-6 py-5 text-[12.5px] leading-[1.7] shadow-[0_10px_30px_-20px_rgba(0,0,0,0.4)]">
            <p className="text-right text-[11.5px]">Lima, <Var>15 de enero de 2027</Var></p>
            <p className="mt-3 font-semibold">Señor <Var>Comercial Andina S.A.C.</Var></p>
            <p className="text-[11.5px] text-[#4A4356]">RUC <Var>20XXXXXXXXX</Var></p>
            <p className="mt-3">
              Por medio de la presente, en representación de <Var>Inversiones del Sur E.I.R.L.</Var>, le requerimos el pago de la renta
              pendiente de <Var>S/ 8,500</Var>, conforme a la cláusula cuarta del contrato
              <CiteChip n={1} /> dentro del plazo de <Var>cinco (5) días hábiles</Var>.
            </p>
            <p className="mt-2 rounded-[8px] bg-[#F1ECF4] px-2 py-1.5 text-[12px] text-[#5B2BC4]">
              <Sparkles size={12} className="mr-1 inline" aria-hidden="true" />
              Alexia sugiere precisar la cuenta de abono. ¿Insertar párrafo?
            </p>
            <p className="mt-2 text-[#665F72]">De no recibir respuesta, procederemos según lo previsto en el contrato…</p>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

function Var({ children }: { children: ReactNode }) {
  return <span className="rounded-[4px] bg-[#FDF3E3] px-1 text-[#8A5210]">{children}</span>;
}


const STEP_DETAIL: { title: string; lines: string[] }[] = [
  { title: "Nombre y cara", lines: ["Nombre: Vigía de plazos", "Rol: control de vencimientos procesales", "Cara: escudo · ámbar · mirada firme"] },
  { title: "Qué hace y cómo trata", lines: ["Misión: avisar plazos de los casos activos", "Trato: formal y directo", "Siempre: citar el documento de origen"] },
  { title: "Qué sabe", lines: ["Calendario de plazos del estudio", "Notas de reuniones vinculadas", "Guía interna de vencimientos"] },
  { title: "Qué puede usar", lines: ["Leer expedientes asignados", "Consultar el radar de plazos", "Preparar recordatorios"] },
  { title: "Cuándo y cuánto actúa", lines: ["Nivel: Observa y avisa", "Horario: lunes a viernes, 8:00", "Nunca: enviar nada sin revisión"] },
  { title: "Instrucciones finales", lines: ["Modo guiado con reglas Siempre / Nunca", "Prioriza plazos de 72 horas", "Resume en tres líneas"] },
  { title: "Prueba antes de activar", lines: ["«¿Qué vence esta semana?»", "→ 2 plazos con su fuente [1] [2]", "Listo para activar"] },
];

const LOOKS = [
  { color: 6, shape: 6, eyes: 1 },
  { color: 0, shape: 6, eyes: 1 },
  { color: 0, shape: 1, eyes: 3 },
  { color: 2, shape: 1, eyes: 0 },
  { color: 2, shape: 5, eyes: 5 },
  { color: 1, shape: 5, eyes: 2 },
  { color: 3, shape: 0, eyes: 4 },
];

export function AgentsPanel({ step: controlled, onStep }: { step?: number; onStep?: (n: number) => void }) {
  const [own, setOwn] = useState(4);
  const step = controlled ?? own;
  const setStep = onStep ?? setOwn;
  const detail = STEP_DETAIL[step];
  return (
    <AppFrame title="Equipo IA · Nuevo agente">
      <div className="grid h-full md:grid-cols-[0.95fr_1.05fr]">
        <ol className="space-y-1 border-b border-[#1B1626]/8 p-4 md:border-b-0 md:border-r">
          {AGENT_STEPS.map((label, i) => (
            <li key={label} className={cn(i > 3 && i !== step && "hidden sm:block")}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-left text-[12.5px] transition",
                  i === step ? "bg-[#1B1626] text-white" : "hover:bg-white",
                )}
              >
                <span
                  className={cn(
                    "grid h-6 w-6 shrink-0 place-items-center rounded-[7px] font-display text-[11px] font-bold",
                    i < step ? "bg-[#E9F5EE] text-[#256347]" : i === step ? "bg-white/15 text-white" : "bg-[#EFE8E1] text-[#4A4356]",
                  )}
                >
                  {i < step ? <Check size={12} aria-hidden="true" /> : i + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>
        <div className="flex flex-col p-4">
          <div className="flex items-center gap-3">
            <Face look={LOOKS[step]} size={52} busy={step === 6} />
            <div>
              <p className="font-display text-[15px] font-bold">Vigía de plazos</p>
              <p className="text-[12px] text-[#665F72]">Paso {step + 1} de 7 · {AGENT_STEPS[step]}</p>
            </div>
          </div>
          <div key={step} className="pub-fade-in mt-4 rounded-[14px] border border-[#1B1626]/8 bg-white p-3.5">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#5B2BC4]">Así trabajará · {detail.title}</p>
            <ul className="mt-2 space-y-1.5 text-[12.5px] leading-[1.5]">
              {detail.lines.map((line) => (
                <li key={line} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B98AF0]" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-auto flex gap-1 pt-3" aria-hidden="true">
            {AGENT_STEPS.map((label, i) => (
              <span key={label} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-[#6D3BE6]" : "bg-[#1B1626]/10")} />
            ))}
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

const DEADLINES = [
  { title: "Contestación de demanda", matter: "EXP-2026-0142 · Civil", left: "2 días", tone: "badge-risk badge-risk-high" },
  { title: "Absolver traslado", matter: "EXP-2026-0098 · Laboral", left: "5 días", tone: "badge-risk badge-risk-medium" },
  { title: "Vencimiento de arrendamiento", matter: "Contrato · Local comercial", left: "18 días", tone: "badge-risk badge-risk-low" },
  { title: "Audiencia de conciliación", matter: "EXP-2026-0117 · Comercial", left: "21 días", tone: "badge-risk badge-risk-low" },
];

const WEEK = ["Lun", "Mar", "Mié", "Jue", "Vie"];

export function DeadlinesPanel() {
  return (
    <AppFrame title="Radar de plazos y agenda">
      <div className="grid h-full md:grid-cols-[1.05fr_0.95fr]">
        <div className="border-b border-[#1B1626]/8 p-4 md:border-b-0 md:border-r">
          <div className="flex items-center gap-2">
            <AlarmClock size={15} className="text-[#6D3BE6]" aria-hidden="true" />
            <p className="font-display text-[13px] font-bold">Próximos vencimientos</p>
          </div>
          <ul className="mt-3 space-y-2">
            {DEADLINES.map((d, i) => (
              <li key={d.title} className={cn("flex items-center justify-between gap-3 rounded-[12px] border border-[#1B1626]/8 bg-white p-2.5", i > 2 && "hidden sm:flex")}>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold">{d.title}</span>
                  <span className="block text-[11.5px] text-[#665F72]">{d.matter}</span>
                </span>
                <span className={cn(d.tone, "shrink-0")}>{d.left}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2">
            <CalendarDays size={15} className="text-[#6D3BE6]" aria-hidden="true" />
            <p className="font-display text-[13px] font-bold">Semana</p>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {WEEK.map((day, i) => (
              <div key={day} className="rounded-[10px] bg-white p-1.5 text-center">
                <p className="text-[10.5px] text-[#665F72]">{day}</p>
                <p className="font-display text-[13px] font-bold">{11 + i}</p>
                <div className="mt-1.5 space-y-1">
                  {i === 1 && <span className="block h-5 rounded-[5px] bg-[#FCECEE]" />}
                  {i === 2 && <span className="block h-8 rounded-[5px] bg-[#F1ECF4]" />}
                  {i === 3 && <span className="block h-5 rounded-[5px] bg-[#FDF3E3]" />}
                  {i === 4 && <span className="block h-6 rounded-[5px] bg-[#E9F5EE]" />}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-[12px] border border-[#1B1626]/8 bg-white p-2.5 text-[12px] leading-[1.5]">
            <p className="font-semibold">Miércoles 10:00 · Reunión con cliente</p>
            <p className="text-[#665F72]">Nota y acuerdos vinculados a EXP-2026-0142</p>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

const RESULTS = [
  { kind: "Casación", court: "Sala Civil · Corte Suprema", sense: "Fundada", year: "2024", summary: "Resolución de arrendamiento por cláusula resolutoria expresa." },
  { kind: "Sentencia", court: "Tribunal Constitucional", sense: "Infundada", year: "2023", summary: "Debido proceso y motivación en procesos de desalojo." },
  { kind: "Resolución", court: "Indecopi · Sala especializada", sense: "Fundada", year: "2022", summary: "Deber de información en contratos de consumo." },
];

export function JurisPanel() {
  return (
    <AppFrame title="Jurisprudencia y normas">
      <div className="flex h-full flex-col p-4">
        <div className="flex items-center gap-2 rounded-[12px] border border-[#1B1626]/12 bg-white px-3 py-2 text-[12.5px]">
          <Search size={14} className="text-[#665F72]" aria-hidden="true" />
          <span className="truncate">resolución Y arrendamiento Y &quot;cláusula resolutoria&quot; NO consumo</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px]">
          <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#1B1626] px-2 py-1 text-white"><Filter size={11} aria-hidden="true" /> Materia: Civil</span>
          <span className="rounded-[8px] bg-white px-2 py-1">Órgano: Corte Suprema</span>
          <span className="rounded-[8px] bg-white px-2 py-1">Sentido: Fundada</span>
          <span className="hidden rounded-[8px] bg-white px-2 py-1 sm:inline">2020–2026</span>
        </div>
        <ul className="mt-3 space-y-2">
          {RESULTS.map((r, i) => (
            <li key={r.summary} className={cn("rounded-[12px] border border-[#1B1626]/8 bg-white p-2.5", i > 1 && "hidden sm:block")}>
              <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#665F72]">
                <FileText size={12} aria-hidden="true" /> {r.kind} · {r.court} · {r.year}
                <span className={cn("ml-auto", r.sense === "Fundada" ? "badge-risk badge-risk-low" : "badge-risk badge-risk-medium")}>{r.sense}</span>
              </div>
              <p className="mt-1 text-[12.5px] font-semibold leading-[1.45]">{r.summary}</p>
            </li>
          ))}
        </ul>
        <p className="mt-auto rounded-[10px] bg-[#FDF3E3] px-3 py-2 text-[11.5px] text-[#8A5210]">
          Corpus de demostración: fichas ilustrativas. Verifica siempre en la fuente oficial.
        </p>
      </div>
    </AppFrame>
  );
}

const DIFF = [
  { clause: "3.ª Plazo", kind: "Modificado", before: "un (1) año", after: "dos (2) años", cls: "badge-risk badge-risk-medium" },
  { clause: "7.ª Penalidad", kind: "Añadido", before: "—", after: "10 % de la renta por día de retraso", cls: "badge-risk badge-risk-high" },
  { clause: "11.ª Arbitraje", kind: "Eliminado", before: "Arbitraje de derecho en Lima", after: "—", cls: "badge-risk badge-risk-high" },
  { clause: "14.ª Notificaciones", kind: "Forma", before: "domicilio", after: "domicilio y correo electrónico", cls: "badge-risk badge-risk-low" },
];

export function DocumentalPanel() {
  return (
    <AppFrame title="Asistente documental · Comparar versiones v2 → v3">
      <div className="flex h-full flex-col p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["12", "cláusulas sin cambios"],
            ["3", "cambios de fondo"],
            ["1", "cambio de forma"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-[12px] bg-white p-2">
              <p className="font-display text-[20px] font-extrabold">{n}</p>
              <p className="text-[11px] leading-tight text-[#665F72]">{l}</p>
            </div>
          ))}
        </div>
        <ul className="mt-3 space-y-2">
          {DIFF.map((d, i) => (
            <li key={d.clause} className={cn("rounded-[12px] border border-[#1B1626]/8 bg-white p-2.5", i > 2 && "hidden sm:block")}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold">Cláusula {d.clause}</span>
                <span className={d.cls}>{d.kind}</span>
              </div>
              <p className="mt-1 font-mono text-[11.5px] leading-[1.6]">
                {d.before !== "—" && <span className="redline-del">{d.before}</span>} {d.after !== "—" && <span className="redline-ins">{d.after}</span>}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-auto text-[11.5px] text-[#665F72]">Cada cambio enlaza a su página en ambas versiones.</p>
      </div>
    </AppFrame>
  );
}

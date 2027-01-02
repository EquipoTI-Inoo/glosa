"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileText, FolderOpen, House, Scale, Search } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { useInView, useReducedMotion } from "@/components/public/hooks";
import { cn } from "@/lib/cn";

const FINDINGS = [
  { text: "El plazo termina antes de empezar.", where: "Cláusula tercera" },
  { text: "La renta figura en soles y en dólares, sin tipo de cambio.", where: "Cláusulas cuarta y quinta" },
  { text: "No se informa para qué se usarán los datos personales.", where: "Cláusula novena" },
];

const CLAUSES: { name: string; text: string; finding?: number }[] = [
  { name: "Primera. Objeto.", text: "El arrendador cede al arrendatario el uso del local comercial ubicado en el distrito de Miraflores, Lima." },
  { name: "Tercera. Plazo.", finding: 0, text: "El arrendamiento tiene un plazo de un año, que vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026." },
  { name: "Cuarta y quinta. Renta.", finding: 1, text: "La renta mensual asciende a S/ 8,500. El pago se efectuará por adelantado, por la suma de US$ 2,300." },
  { name: "Novena. Datos personales.", finding: 2, text: "El arrendatario autoriza al arrendador el tratamiento de los datos personales que entregue con ocasión del contrato." },
  { name: "Décima. Notificaciones.", text: "Las partes señalan como domicilio el indicado en la introducción de este documento." },
];

const RAIL = [House, FolderOpen, FileText, Scale];
const INTERVAL = 4200;

/**
 * La ventana de LexIA en la portada: cada hallazgo de Alexia queda unido por un hilo
 * al pasaje del contrato que lo sustenta. Avanza solo hasta que la persona lo toca.
 */
export function WorkspaceDemo() {
  const bodyRef = useRef<HTMLDivElement>(null);
  const findingRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const clauseRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const inView = useInView(bodyRef);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [thread, setThread] = useState<string | null>(null);

  const draw = useCallback(() => {
    const body = bodyRef.current?.getBoundingClientRect();
    const from = findingRefs.current[active]?.getBoundingClientRect();
    const to = clauseRefs.current[active]?.getBoundingClientRect();
    // En móvil el contrato va debajo de los hallazgos: no hay hilo.
    if (!body || !from || !to || to.left <= from.right) return setThread(null);
    const x1 = from.right - body.left;
    const y1 = from.top + from.height / 2 - body.top;
    const x2 = to.left - body.left;
    const y2 = to.top + 14 - body.top;
    const mid = x1 + (x2 - x1) * 0.5;
    setThread(`M${x1} ${y1}H${mid}V${y2}H${x2}`);
  }, [active]);

  useLayoutEffect(() => {
    draw();
    const body = bodyRef.current;
    if (!body || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(draw);
    observer.observe(body);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!inView || reduced || touched) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % FINDINGS.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [inView, reduced, touched, active]);

  return (
    <div
      role="group"
      aria-label="Ejemplo ilustrativo: hallazgos de Alexia enlazados a las cláusulas de un contrato"
      className="overflow-hidden rounded-[16px] border border-[#2A3A5C] bg-[#0A1428] shadow-[0_32px_64px_-32px_rgba(10,20,40,0.55)]"
      onPointerEnter={() => setTouched(true)}
      onFocusCapture={() => setTouched(true)}
    >
      <div className="flex h-12 items-center gap-3 px-4 text-white" aria-hidden="true">
        <Logo force="dark" className="origin-left scale-[0.72]" />
        <span className="ml-2 hidden h-7 w-[280px] items-center justify-between rounded-full border border-white/20 bg-white/10 px-3 text-[12px] text-white/80 sm:flex">
          Buscar en LexIA <Search size={13} />
        </span>
        <span className="hidden h-7 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 sm:flex">
          <AlexiaSpark size={16} tone="light" />
        </span>
        <span className="ml-auto text-[12px] text-white/70">Datos de ejemplo</span>
      </div>

      <div className="flex">
        <div className="hidden w-14 shrink-0 flex-col items-center gap-2 pt-3 text-white/60 md:flex" aria-hidden="true">
          {RAIL.map((Icon, i) => (
            <span key={i} className={cn("grid h-9 w-9 place-items-center rounded-full", i === 2 && "bg-white/12 text-white")}>
              <Icon size={17} />
            </span>
          ))}
        </div>

        <div ref={bodyRef} className="relative grid min-w-0 flex-1 bg-[#F4F6FA] text-[#111D36] md:rounded-tl-[16px] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-16 lg:p-6">
          <div className="flex flex-col border-b border-[#E3E8EF] bg-white p-5 lg:rounded-[16px] lg:border lg:p-6">
            <div className="flex items-center gap-2.5">
              <AlexiaSpark size={26} motion="idle" />
              <p className="text-[15px] font-medium">Alexia</p>
            </div>
            <p className="mt-4 text-[14px] leading-[1.6] text-[#434B5B]">Encontré tres puntos que conviene revisar antes de enviar el contrato.</p>
            <ol className="mt-4 space-y-2">
              {FINDINGS.map((f, i) => (
                <li key={f.where}>
                  <button
                    ref={(el) => {
                      findingRefs.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={active === i}
                    onClick={() => setActive(i)}
                    className={cn(
                      "flex w-full gap-3 rounded-[10px] border px-3.5 py-3 text-left text-[14px] leading-[1.5] transition-colors duration-200",
                      active === i ? "border-[#1E4FD8] bg-[#F3F7FF]" : "border-[#E3E8EF] hover:bg-[#F4F6FA]",
                    )}
                  >
                    <span className={cn("font-mono text-[13px] leading-[1.6]", active === i ? "text-[#1E4FD8]" : "text-[#576072]")}>[{i + 1}]</span>
                    <span>
                      <span className="block font-medium">{f.text}</span>
                      <span className="block text-[13px] text-[#576072]">{f.where}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] leading-[1.5] text-[#576072] lg:mt-auto lg:pt-5">Alexia propone. El abogado decide.</p>
          </div>

          <div className="bg-white p-5 sm:p-8 lg:rounded-[4px] lg:border lg:border-[#E3E8EF] lg:px-10 lg:py-9">
            <p className="text-center text-[14px] font-semibold">Contrato de arrendamiento de local comercial</p>
            <div className="mt-5 space-y-3">
              {CLAUSES.map((c) => (
                <p
                  key={c.name}
                  ref={(el) => {
                    if (c.finding !== undefined) clauseRefs.current[c.finding] = el;
                  }}
                  className={cn(
                    "-mx-3 border-l-2 px-3 py-1 text-[14px] leading-[1.75] transition-colors duration-200",
                    c.finding === undefined && "hidden lg:block",
                    active === c.finding ? "border-[#1E4FD8] bg-[#F3F7FF] text-[#111D36]" : "border-transparent text-[#576072]",
                  )}
                >
                  <strong className="font-semibold">{c.name}</strong> {c.text}
                </p>
              ))}
            </div>
          </div>

          {thread && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
              <path key={thread} d={thread} pathLength={1} fill="none" stroke="#1E4FD8" strokeWidth="1.5" strokeLinejoin="round" className="workspace-thread" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

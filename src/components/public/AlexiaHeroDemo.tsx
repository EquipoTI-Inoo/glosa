"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { useInView, useReducedMotion } from "@/components/public/hooks";
import { cn } from "@/lib/cn";

const QUERY = "¿Qué riesgos tiene este contrato de arrendamiento antes de enviarlo al cliente?";

const LINES = [
  { text: "El plazo de la cláusula tercera termina antes de empezar", cite: 1 },
  { text: "La renta figura en soles y en dólares sin tipo de cambio", cite: 2 },
  { text: "No informa la finalidad del tratamiento de datos personales", cite: 3 },
];

const SOURCES: Record<number, { title: string; quote: string }> = {
  1: { title: "Contrato · Cláusula 3.ª · pág. 2", quote: "«…vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026…»" },
  2: { title: "Contrato · Cláusulas 4.ª y 5.ª", quote: "«…S/ 8,500 mensuales…» / «…US$ 2,300…»" },
  3: { title: "Ley N.º 29733 · Ficha ilustrativa", quote: "Deber de informar al titular la finalidad del tratamiento." },
};

/**
 * Fases: 0 escribe la consulta · 1 «Alexia está revisando…» · 2-4 aparecen las líneas ·
 * 5-7 se ilumina cada cita · 8 reposo. El estado inicial (SSR) es el final, con
 * todo el texto presente: el alto es fijo y solo cambian opacity/transform.
 */
const DONE = 8;

export function AlexiaHeroDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(DONE);
  const [typed, setTyped] = useState(QUERY.length);
  const [cite, setCite] = useState(2);

  useEffect(() => {
    if (!inView || reduced) return;
    let cancelled = false;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => !cancelled && fn(), ms));

    function cycle(start: number) {
      at(start, () => {
        setPhase(0);
        setTyped(0);
        setCite(0);
      });
      const typeStart = start + 300;
      for (let i = 1; i <= QUERY.length; i++) at(typeStart + i * 28, () => setTyped(i));
      const afterType = typeStart + QUERY.length * 28 + 300;
      at(afterType, () => setPhase(1));
      at(afterType + 1300, () => setPhase(2));
      at(afterType + 1800, () => setPhase(3));
      at(afterType + 2300, () => setPhase(4));
      at(afterType + 2900, () => { setPhase(5); setCite(1); });
      at(afterType + 4100, () => { setPhase(6); setCite(2); });
      at(afterType + 5300, () => { setPhase(7); setCite(3); });
      at(afterType + 6500, () => { setPhase(DONE); setCite(2); });
      at(afterType + 9500, () => cycle(0));
    }
    cycle(2200);
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [inView, reduced]);

  const shownLines = phase >= 5 ? 3 : Math.max(0, phase - 1);
  const source = SOURCES[cite] ?? SOURCES[2];

  return (
    <div
      ref={ref}
      className="relative flex h-[500px] w-full flex-col overflow-hidden rounded-[22px] border border-white/14 bg-[#0C172E]/80 p-4 text-white shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:h-[450px] sm:p-5"
      aria-label="Ejemplo ilustrativo de una consulta a Alexia con citas numeradas"
      role="img"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <AlexiaAvatar size="sm" mood={phase === 1 ? "thinking" : "idle"} label="" />
          <div>
            <p className="font-display text-[13.5px] font-bold">Alexia</p>
            <p className="text-[11px] text-white/60">Expediente EXP-2026-0142</p>
          </div>
        </div>
        <span className="rounded-[6px] border border-[#BFD0EA]/40 bg-[#BFD0EA]/12 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-[0.1em] text-[#E6D3A6]">
          Ejemplo
        </span>
      </div>

      <div className="mt-4 ml-auto max-w-[92%] rounded-[14px] rounded-tr-[4px] bg-white px-3.5 py-2.5 text-[13px] leading-[1.55] text-[#111D36]">
        <span>{QUERY.slice(0, typed)}</span>
        <span className="opacity-0">{QUERY.slice(typed)}</span>
      </div>

      <div className="relative mt-3 h-[22px]">
        <p className={cn("absolute inset-0 flex items-center gap-2 text-[12.5px] transition-opacity duration-300", phase === 1 ? "opacity-100" : "opacity-0")} aria-hidden="true">
          <Sparkles size={13} className="text-[#DCCFA6]" />
          <span className="pub-shimmer font-medium">Alexia está revisando el contrato…</span>
        </p>
        <p className={cn("absolute inset-0 flex items-center gap-2 text-[12px] text-white/65 transition-opacity duration-300", phase >= 2 ? "opacity-100" : "opacity-0")}>
          <FileText size={13} aria-hidden="true" /> 3 hallazgos · cada uno con su fuente
        </p>
      </div>

      <ol className="mt-2 space-y-2">
        {LINES.map((line, i) => (
          <li
            key={line.cite}
            className={cn(
              "flex items-start gap-2 rounded-[12px] border px-3 py-2 text-[13px] leading-[1.5] transition-[opacity,transform] duration-500",
              i < shownLines ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
              cite === line.cite ? "border-[#C2A15A]/60 bg-white/[0.08]" : "border-white/10 bg-white/[0.03]",
            )}
          >
            <span className="min-w-0 flex-1">{line.text}</span>
            <span
              className={cn(
                "mt-0.5 inline-flex h-[19px] min-w-[24px] shrink-0 items-center justify-center rounded-[6px] font-mono text-[11px] font-semibold transition-colors",
                cite === line.cite ? "bg-[#C2A15A] text-[#0A1428]" : "bg-white/10 text-[#D9C089]",
              )}
            >
              [{line.cite}]
            </span>
          </li>
        ))}
      </ol>

      <div
        className={cn(
          "mt-auto rounded-[14px] border border-white/12 bg-[#1A2A4A] p-3 transition-[opacity,transform] duration-500",
          phase >= 5 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        <p className="flex items-center gap-2 text-[11.5px] font-semibold text-white/75">
          <span className="inline-flex h-[18px] min-w-[22px] items-center justify-center rounded-[5px] bg-[#C2A15A] font-mono text-[10.5px] text-[#0A1428]">[{cite || 2}]</span>
          {source.title}
        </p>
        <p className="mt-1.5 font-mono text-[11.5px] leading-[1.55] text-[#F1E6CC]">{source.quote}</p>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Bot, Clock, FileCheck2, PenLine, Scale, Sparkles } from "lucide-react";
import { AgentsPanel, AlexiaPanel, DeadlinesPanel, DrafterPanel, JurisPanel, ReviewerPanel } from "@/components/public/mockups/panels";
import { useInView, useReducedMotion } from "@/components/public/hooks";
import { cn } from "@/lib/cn";

type Tab = { id: string; label: string; icon: ReactNode; title: string; text: string; panel: ReactNode };

const TABS: Tab[] = [
  { id: "alexia", label: "Alexia", icon: <Sparkles size={15} />, title: "Respuestas con citas verificables", text: "Pregunta sobre el expediente y pulsa [1], [2] o [3] para ver el pasaje literal que sustenta cada punto.", panel: <AlexiaPanel /> },
  { id: "revisor", label: "Revisor y redline", icon: <FileCheck2 size={15} />, title: "Hallazgos por severidad y redline", text: "Cada hallazgo apunta a su cláusula. Compara el texto original con la alternativa y acepta solo lo que apruebes.", panel: <ReviewerPanel /> },
  { id: "redactor", label: "Redactor", icon: <PenLine size={15} />, title: "Editor tipo Word con plantillas peruanas", text: "Variables del caso, sugerencias de Alexia con su fuente y exportación nativa a .docx.", panel: <DrafterPanel /> },
  { id: "equipo-ia", label: "Equipo IA", icon: <Bot size={15} />, title: "Agentes jurídicos creados en 7 pasos", text: "Define identidad, misión, conocimiento, funciones, autonomía e instrucciones, y pruébalo antes de activarlo.", panel: <AgentsPanel /> },
  { id: "plazos", label: "Radar de plazos", icon: <Clock size={15} />, title: "Plazos y agenda del estudio a la vista", text: "Vencimientos procesales y contractuales con cuenta regresiva, junto a la agenda semanal y las reuniones.", panel: <DeadlinesPanel /> },
  { id: "jurisprudencia", label: "Jurisprudencia y fuentes", icon: <Scale size={15} />, title: "Búsqueda con operadores y filtros", text: "Filtra por materia, órgano, periodo y sentido del fallo. Corpus de demostración: verifica en la fuente oficial.", panel: <JurisPanel /> },
];

const INTERVAL = 7000;

export function ProductTabs() {
  const [active, setActive] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(wrapRef);
  const reduced = useReducedMotion();
  const auto = inView && !interacted && !reduced;

  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(() => setActive((i) => (i + 1) % TABS.length), INTERVAL);
    return () => window.clearTimeout(t);
  }, [auto, active]);

  function select(i: number, focus = false) {
    setInteracted(true);
    setActive(i);
    if (focus) tabRefs.current[i]?.focus();
    tabRefs.current[i]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = TABS.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = active === last ? 0 : active + 1;
    else if (event.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  }

  return (
    <div ref={wrapRef} onFocusCapture={() => setInteracted(true)} onPointerDown={() => setInteracted(true)}>
      <div
        role="tablist"
        aria-label="Módulos de LexIA"
        onKeyDown={onKeyDown}
        className="pub-tabs -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0"
      >
        {TABS.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            id={`tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => select(i)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-[12px] border px-3.5 py-2.5 font-display text-[13.5px] font-bold transition",
              i === active ? "border-white/25 bg-white text-[#111D36]" : "border-white/12 bg-white/[0.05] text-white/85 hover:bg-white/[0.1]",
            )}
          >
            <span aria-hidden="true" className={i === active ? "text-[#1B2F5B]" : "text-[#D9C089]"}>{tab.icon}</span>
            {tab.label}
            {i === active && auto && (
              <span
                key={`p-${active}`}
                aria-hidden="true"
                className="pub-progress absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#BFD0EA] via-[#DCCFA6] to-[#C2A15A]"
                style={{ animationDuration: `${INTERVAL}ms` }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)]">
        {TABS.map((tab, i) => (
          <div
            key={tab.id}
            id={`panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
            tabIndex={0}
            inert={i !== active}
            className={cn(
              "[grid-area:1/1] grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 transition-[opacity,transform] duration-300 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] lg:items-center lg:gap-10",
              i === active ? "visible opacity-100" : "invisible translate-y-2 opacity-0",
            )}
          >
            <div className="text-white">
              <h3 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[26px]">{tab.title}</h3>
              <p className="mt-3 text-[15px] leading-[1.7] text-white/78">{tab.text}</p>
              <p className="mt-3 text-[12.5px] text-white/60">Datos ilustrativos rotulados «Ejemplo».</p>
            </div>
            <div className="h-[430px] min-w-0 sm:h-[400px] lg:h-[420px]">{tab.panel}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Face } from "@/components/equipo/AgentAvatar";
import { btn, card } from "@/components/equipo/kit";
import { IDEAS } from "@/lib/agents/studio";
import { cn } from "@/lib/cn";

/**
 * Plantillas estáticas (los agentes por defecto de LexIA). Se muestran siempre y
 * de inmediato: no dependen de la API. Usar una abre el constructor con la
 * plantilla cargada; el agente solo se crea si el usuario lo guarda.
 */
export function AgentTemplates({ canManage, inUse = [] }: { canManage: boolean; inUse?: string[] }) {
  const used = new Set(inUse);
  return (
    <section aria-labelledby="plantillas-titulo" className="mt-10">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="plantillas-titulo" className="font-display text-[15px] font-bold">
          Plantillas listas para usar
        </h2>
        <p className="text-[13px] text-ink-3">
          {canManage ? "Parte de una y ajústala antes de activarla." : "Un socio o administrador puede activarlas para el estudio."}
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" data-templates>
        {IDEAS.map((idea) => (
          <li key={idea.key} className={cn(card, "flex flex-col gap-3 p-4 shadow-none")}>
            <div className="flex items-center gap-3">
              <Face look={idea.look} size={36} />
              <div className="min-w-0">
                <h3 className="truncate font-display text-[15px] leading-tight font-bold">{idea.name}</h3>
                <p className="truncate text-[12.5px] text-ink-3">{idea.audience}</p>
              </div>
            </div>
            <p className="line-clamp-2 flex-1 text-[13px] text-ink-2">{idea.mission}</p>
            <div className="flex items-center justify-between gap-2">
              {used.has(idea.name) ? <span className="text-[12.5px] text-ink-3">Ya está en tu equipo</span> : <span />}
              {canManage ? (
                <Link className={cn(btn.soft, btn.sm)} href={`/equipo-ia/nuevo?plantilla=${encodeURIComponent(idea.key)}`} aria-label={`Usar plantilla ${idea.name}`}>
                  Usar plantilla
                  <ArrowRight size={14} aria-hidden />
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

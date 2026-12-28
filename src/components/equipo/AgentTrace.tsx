import { Check, CircleAlert, Eye, Hourglass, Info, type LucideIcon } from "lucide-react";
import { MODULES, type StudioModule } from "@/lib/agents/studio";
import type { AgentTraceStep } from "@/lib/agents/types";
import { cn } from "@/lib/cn";

/**
 * Los pasos de un trabajo de IA: qué hizo, dónde lo miró y en qué quedó
 * (port de resources/js/Trace.tsx de Nortia ERP). Acepta también la traza
 * antigua de LexIA ({step: "contexto" | "motor" | …}) de runs previos al estudio.
 */

type State = AgentTraceStep["state"];

const LOOK: Record<State, [LucideIcon, string, string]> = {
  leido: [Eye, "Consultó", "Consultaría"],
  hecho: [Check, "Hizo", "Haría"],
  propuesto: [Hourglass, "Propuso", "Propondría"],
  error: [CircleAlert, "No pudo", "No podría"],
  nota: [Info, "Nota", "Nota"],
};

const WHERE: Record<string, string> = {
  ...Object.fromEntries(Object.entries(MODULES).map(([key, value]) => [key, value.label])),
  conocimiento: "Conocimiento propio",
  motor: "Motor",
  validacion: "Validación",
  autonomia: "Autonomía",
} satisfies Record<StudioModule | string, string>;

/** Convierte cualquier paso guardado (nuevo o antiguo) al formato de la traza. */
export function toSteps(trace: unknown[] | undefined): AgentTraceStep[] {
  if (!Array.isArray(trace)) return [];
  return trace.flatMap((raw): AgentTraceStep[] => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    if (typeof item.state === "string" && typeof item.do === "string" && item.state in LOOK) {
      return [
        {
          state: item.state as State,
          do: item.do,
          area: typeof item.area === "string" ? item.area : undefined,
          with: typeof item.with === "string" ? item.with : undefined,
        },
      ];
    }
    // Traza anterior al estudio de agentes.
    switch (item.step) {
      case "contexto":
        return [{ state: "leido", do: `Contexto del estudio: ${Number(item.cases) || 0} casos`, area: "casos" }];
      case "motor":
        return [
          {
            state: "nota",
            do: item.provider === "anthropic" ? `Analizó con ${String(item.model ?? "Claude")}` : "Analizó con las reglas locales",
            area: "motor",
          },
        ];
      case "validacion":
        return Number(item.discarded) > 0
          ? [{ state: "error", do: `Descartó ${Number(item.discarded)} propuesta(s) no válidas`, area: "validacion" }]
          : [];
      case "autonomia":
        return [{ state: "nota", do: `Autonomía: ${String(item.value ?? "")}`, area: "autonomia" }];
      default:
        return [];
    }
  });
}

export function AgentTrace({
  trace,
  cause,
  open,
  hypothetical,
  className,
}: {
  trace: unknown[] | undefined;
  cause?: string;
  open?: boolean;
  /** Ensayo: los verbos van en condicional («Propondría»). */
  hypothetical?: boolean;
  className?: string;
}) {
  const steps = toSteps(trace);
  if (!steps.length) return null;
  return (
    <details className={cn("group mt-3", className)} open={open}>
      <summary className="cursor-pointer rounded-[8px] text-[13px] font-medium text-primary-text hover:underline">
        {steps.length === 1 ? "Ver el paso" : `Ver los ${steps.length} pasos`}
      </summary>
      {cause ? (
        <p className="mt-2 text-[13px]">
          <span className="text-ink-3">Motivo: </span>
          {cause}
        </p>
      ) : null}
      <ol className="mt-2.5 space-y-2.5">
        {steps.map((step, index) => {
          const [Icon, past, maybe] = LOOK[step.state];
          return (
            <li key={index} className="flex gap-2.5 text-[13px] leading-5">
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  step.state === "hecho" && "bg-primary text-primary-fg",
                  step.state === "propuesto" && "bg-primary-subtle text-primary-text",
                  step.state === "error" && "border border-risk-high-line text-risk-high",
                  (step.state === "leido" || step.state === "nota") && "border border-border bg-card text-ink-2",
                )}
                aria-hidden
              >
                <Icon size={12} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 break-words">
                <span className="text-ink-3">{hypothetical ? maybe : past}: </span>
                {step.do}
                {step.area || step.with ? (
                  <span className="block text-[12.5px] text-ink-3">
                    {[step.area ? (WHERE[step.area] ?? step.area) : null, step.with].filter(Boolean).join(" · ")}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

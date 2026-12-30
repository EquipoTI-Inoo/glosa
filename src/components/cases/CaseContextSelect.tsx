"use client";

import { Briefcase } from "lucide-react";
import { casePrimaryLabel } from "@/lib/cases/display";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

/**
 * Selector de caso propio de cada pantalla. Sustituye al antiguo selector global de la
 * cabecera: cambia el mismo estado compartido (activeMatterId) que usan Alexia, «Guardar en
 * caso» y las demás vistas, pero vive junto a la herramienta que lo necesita.
 */
export function CaseContextSelect({
  allowNone = false,
  className,
}: {
  /** Ofrece «Sin caso» para trabajar sin expediente en contexto. */
  allowNone?: boolean;
  className?: string;
}) {
  const { cases, contextMatter, activeMatter, setActiveMatterId, clearActiveMatter } = useWorkspace();
  if (cases.length === 0) return null;
  const value = allowNone ? (contextMatter?.id ?? "") : activeMatter.id;
  const current = cases.find((matter) => matter.id === value);
  // El tooltip conserva la información útil del caso (código y parte) sin repetirla en pantalla.
  const tip = current
    ? `Caso en contexto: ${casePrimaryLabel(current)} · ${current.code} · ${current.representedParty}`
    : "Caso en contexto: ninguno";
  return (
    <label
      className={cn(
        "inline-flex h-9 min-w-0 max-w-full items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-ink-2 focus-within:ring-2 focus-within:ring-primary/40 sm:h-8",
        className,
      )}
      title={tip}
    >
      <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
      <select
        aria-label="Caso en contexto"
        value={value}
        onChange={(event) => {
          if (event.target.value) setActiveMatterId(event.target.value);
          else clearActiveMatter();
        }}
        className="min-w-0 max-w-[200px] truncate bg-transparent text-[12px] text-ink focus:outline-none"
      >
        {allowNone && <option value="">Sin caso</option>}
        {cases.map((matter) => (
          <option key={matter.id} value={matter.id}>
            {casePrimaryLabel(matter)} · {matter.representedParty}
          </option>
        ))}
      </select>
    </label>
  );
}

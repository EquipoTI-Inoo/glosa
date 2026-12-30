"use client";

import { CircleHelp } from "lucide-react";
import { useTour } from "@/components/tour/TourProvider";

/** Botón «?» de la cabecera: vuelve a mostrar el recorrido de la pantalla actual. */
export function TourHelpButton() {
  const { startCurrent, active } = useTour();
  return (
    <button
      type="button"
      onClick={startCurrent}
      disabled={active}
      data-tour="ayuda"
      className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-50"
      aria-label="Ver recorrido de esta pantalla"
      title="Ver recorrido de esta pantalla"
    >
      <CircleHelp size={15} aria-hidden="true" />
    </button>
  );
}

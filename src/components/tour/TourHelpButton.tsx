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
      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-white/85 hover:bg-white/10 disabled:opacity-50"
      aria-label="Ver recorrido de esta pantalla"
      title="Ver recorrido de esta pantalla"
    >
      <CircleHelp size={16} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

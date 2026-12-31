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
      className="lx-icon-btn disabled:opacity-50"
      aria-label="Ver recorrido de esta pantalla"
      title="Ver recorrido de esta pantalla"
    >
      <CircleHelp size={16} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

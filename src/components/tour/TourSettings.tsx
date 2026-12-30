"use client";

import { useState } from "react";
import { Compass, RotateCcw } from "lucide-react";
import { useTour } from "@/components/tour/TourProvider";

const secondaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-2 disabled:opacity-60";

/** Mi perfil → Ajustes: repetir el recorrido de bienvenida o los consejos por módulo. */
export function TourSettings() {
  const { startTour, reset, active } = useTour();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section data-tour="perfil-recorrido" className="rounded-[14px] border border-border bg-card p-5" aria-labelledby="perfil-recorrido-titulo">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-[#1B2F5B] dark:text-[#C2A15A]">
          <Compass size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="perfil-recorrido-titulo" className="font-display text-[15px] font-bold text-ink">
            Recorrido guiado de Alexia
          </h3>
          <p className="mt-1 text-[13px] text-ink-2">
            Alexia te enseña la plataforma paso a paso. También puedes abrir el recorrido de cualquier pantalla con el botón «?» de la cabecera.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={secondaryBtn} disabled={active} onClick={() => startTour("bienvenida")}>
              <Compass size={15} aria-hidden="true" />
              Volver a ver el recorrido
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => {
                void reset("modules").then(() => setMessage("Listo. Alexia volverá a darte los consejos la próxima vez que entres a cada módulo."));
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reiniciar los consejos por módulo
            </button>
          </div>
          {message && (
            <p role="status" className="mt-3 text-[13px] text-ink-2">
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

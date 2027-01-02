"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { Search } from "lucide-react";
import { useInView } from "@/components/public/hooks";
import { cn } from "@/lib/cn";

/** Tarjeta azul noche: la luz sigue al cursor y la escena solo corre mientras se ve. */
export function SceneCard({ scene, children, className }: { scene: "contrato" | "normas" | "plazos"; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const Scene = SCENES[scene];

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} data-play={inView || undefined} className={cn("scene-card pub-night", className)}>
      <div aria-hidden="true" className={cn("scene", `scene-${scene}`)}>
        <Scene />
        <span className="scene-tag">Ejemplo</span>
      </div>
      {children}
    </div>
  );
}

function ContractScene() {
  return (
    <div className="scene-paper">
      <p className="scene-muted">Tercera. Plazo.</p>
      <p>
        El arrendamiento vence el <span className="scene-del">1 de marzo de 2026</span>{" "}
        <span className="scene-ins">28 de febrero de 2027</span>
      </p>
      <span className="scene-accept">Cambio aceptado por ti</span>
    </div>
  );
}

function SearchScene() {
  return (
    <div>
      <p className="scene-search">
        <Search size={15} /> <span className="scene-type">arrendamiento Y plazo NO consumo</span>
      </p>
      <ol className="scene-results">
        {["Resolución del contrato", "Cláusula resolutoria", "Restitución del bien"].map((text, i) => (
          <li key={text} style={{ animationDelay: `${i * 0.18}s` }}>
            <span className="scene-cite">[{i + 1}]</span> {text}
          </li>
        ))}
      </ol>
    </div>
  );
}

function DeadlineScene() {
  return (
    <div>
      <div className="scene-days">
        {Array.from({ length: 15 }, (_, i) => (
          <span key={i} className={cn(i === 11 && "is-due")} />
        ))}
        <i className="scene-today" />
      </div>
      <p className="scene-due">
        <span>Contestación de demanda</span>
        <strong>Vence en 2 días</strong>
      </p>
    </div>
  );
}

const SCENES = { contrato: ContractScene, normas: SearchScene, plazos: DeadlineScene };

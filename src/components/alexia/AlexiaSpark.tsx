import { useId } from "react";
import { cn } from "@/lib/cn";

/** auto: fondos claros (y oscuros con el tema noche). light: siempre sobre azul noche, como la barra superior. */
export type AlexiaSparkTone = "auto" | "light";

/**
 * none: quieto. idle: un destello breve cada pocos segundos. enter: se dibuja al aparecer y queda en reposo.
 * thinking: el núcleo gira y late mientras Alexia responde.
 * Dentro de un `.alexia-spark-host` (un botón), también reacciona al pasar el cursor.
 */
export type AlexiaSparkMotion = "none" | "idle" | "enter" | "thinking";

/** Icono propio de Alexia en toda la app: la «A» abierta con un destello de IA en su centro. */
export function AlexiaSpark({
  size = 24,
  tone = "auto",
  motion = "none",
  className,
  title,
}: {
  size?: number;
  tone?: AlexiaSparkTone;
  motion?: AlexiaSparkMotion;
  className?: string;
  title?: string;
}) {
  const gradientId = `alexia-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const light = tone === "light";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={cn("alexia-spark shrink-0", motion !== "none" && `is-${motion}`, className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradientId} x1="14" y1="42" x2="34" y2="22" gradientUnits="userSpaceOnUse">
          <stop className={light ? "[stop-color:#8FB4FF]" : "[stop-color:#1E3FD8] dark:[stop-color:#8FB4FF]"} />
          <stop offset="1" className={light ? "[stop-color:#5FE3F5]" : "[stop-color:#12A5D8] dark:[stop-color:#5FE3F5]"} />
        </linearGradient>
      </defs>
      <path
        d="M5 42 24 6l19 36"
        pathLength={1}
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("alexia-spark-a", light ? "stroke-white" : "stroke-[#1B2F5B] dark:stroke-white")}
      />
      <path className="alexia-spark-core" d="M24 22c1.3 7 3.2 8.9 10 10-6.8 1.1-8.7 3-10 10-1.3-7-3.2-8.9-10-10 6.8-1.1 8.7-3 10-10Z" fill={`url(#${gradientId})`} />
    </svg>
  );
}

import { useId } from "react";
import { cn } from "@/lib/cn";

/** auto: fondos claros (y oscuros con el tema noche). light: siempre sobre azul noche, como la barra superior. */
export type AlexiaSparkTone = "auto" | "light";

const MAIN_PATH = "M22 4.5c.7 7.4 3.2 12.2 9.8 14.2-6.2 1.6-9 6.4-9.6 14.6-.8-8-3.6-12.8-9.8-14.6C18.8 16.6 21.2 11.8 22 4.5Z";
const ACCENT_PATH = "M36.5 28.2c.3 2.6 1.2 4.2 3.4 4.9-2.1.6-3.1 2.2-3.3 5-.3-2.7-1.3-4.3-3.4-4.9 2.2-.7 3.1-2.3 3.3-5Z";

/**
 * Icono de Alexia en toda la app. Provisional: conserva el destello anterior hasta que se
 * elija el definitivo; basta con cambiar los dos trazos de arriba.
 */
export function AlexiaSpark({
  size = 24,
  tone = "auto",
  className,
  title,
}: {
  size?: number;
  tone?: AlexiaSparkTone;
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
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradientId} x1="8" y1="6" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor={light ? "#F3DFA6" : "#D9B45F"} />
          <stop offset="1" stopColor={light ? "#C2A15A" : "#9C6F1E"} />
        </linearGradient>
      </defs>
      <path d={MAIN_PATH} fill={`url(#${gradientId})`} />
      <path d={ACCENT_PATH} className={light ? "fill-white" : "fill-[#1B2F5B] dark:fill-white"} />
    </svg>
  );
}

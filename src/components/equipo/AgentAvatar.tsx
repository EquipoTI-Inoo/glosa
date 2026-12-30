import type { ReactNode } from "react";
import { lookFor } from "@/lib/agents/studio";
import type { AgentLook } from "@/lib/agents/types";
import { cn } from "@/lib/cn";

/**
 * Cara de cada agente: un color, una forma y una mirada (port de resources/js/agents.tsx
 * de Nortia ERP). Los colores salen de la paleta LexIA azul noche con dorado sobrio, en
 * tonos claros para que la tinta de los ojos (#111D36) se lea en modo claro y oscuro.
 * Los looks se guardan por índice: el orden de COLORS no debe cambiar.
 */

export const COLORS: [string, string][] = [
  ["Acero", "#A9BCDD"], // antes Lavanda
  ["Dorado", "#D9C089"], // antes Durazno
  ["Pizarra", "#B4BFCF"], // antes Rosa
  ["Jade", "#9FCBB5"],
  ["Celeste", "#A8C6E6"],
  ["Marino", "#8FA6CF"], // antes Violeta
  ["Ámbar", "#E3C178"],
  ["Plata", "#C9D0DA"], // antes Coral
  ["Arena", "#DCCFB4"],
  ["Niebla", "#C3CAD8"],
];

export const SHAPES: [string, string][] = [
  ["Gota suave", "M32 4c16 0 28 11 28 28S48 60 32 60 4 49 4 32 16 4 32 4Z"],
  ["Cuadro redondo", "M20 4h24c11 0 16 5 16 16v24c0 11-5 16-16 16H20C9 60 4 55 4 44V20C4 9 9 4 20 4Z"],
  [
    "Flor",
    "M32 3c5 0 8 4 10 7 4-1 9-1 12 3 3 3 3 8 2 12 3 2 6 5 6 9s-3 7-6 9c1 4 1 9-2 12-3 4-8 4-12 3-2 3-5 6-10 6s-8-3-10-6c-4 1-9 1-12-3-3-3-3-8-2-12-3-2-6-5-6-9s3-7 6-9c-1-4-1-9 2-12 3-4 8-4 12-3 2-3 5-7 10-7Z",
  ],
  ["Colina", "M32 5c17 0 27 14 27 33 0 16-7 22-27 22S5 54 5 38C5 19 15 5 32 5Z"],
  ["Panal", "M27 5c3-2 7-2 10 0l17 10c3 2 5 5 5 9v17c0 4-2 7-5 9L37 59c-3 2-7 2-10 0L10 50c-3-2-5-5-5-9V24c0-4 2-7 5-9L27 5Z"],
  ["Hoja", "M30 4h22c5 0 8 3 8 8v20c0 17-11 28-28 28H12c-5 0-8-3-8-8V30C4 14 14 4 30 4Z"],
  ["Escudo", "M14 5h36c6 0 9 4 9 10v16c0 15-12 25-27 29C17 56 5 46 5 31V15C5 9 8 5 14 5Z"],
  ["Nube", "M22 12c3-5 8-8 14-8 9 0 15 6 16 14 5 2 8 7 8 14 0 11-8 20-20 24-14 5-32 1-35-14-2-9 0-15 5-19 1-5 6-10 12-11Z"],
];

/** Tinta de los ojos: noche LexIA, fija para que contraste con los colores claros en ambos modos. */
const INK = "#111D36";

export const EYES: [string, ReactNode][] = [
  [
    "Atentos",
    <g key="Atentos">
      <circle cx="23" cy="32" r="4.6" fill={INK} />
      <circle cx="41" cy="32" r="4.6" fill={INK} />
    </g>,
  ],
  [
    "Firmes",
    <g key="Firmes">
      <rect x="19.5" y="24" width="7" height="16" rx="3.5" fill={INK} />
      <rect x="37.5" y="24" width="7" height="16" rx="3.5" fill={INK} />
    </g>,
  ],
  [
    "Alegres",
    <g key="Alegres" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round">
      <path d="M17.5 35c2-6 9-6 11 0" />
      <path d="M35.5 35c2-6 9-6 11 0" />
    </g>,
  ],
  [
    "Curiosos",
    <g key="Curiosos">
      <circle cx="22.5" cy="31" r="8" fill="#fff" />
      <circle cx="41.5" cy="31" r="8" fill="#fff" />
      <circle cx="24.5" cy="31" r="4" fill={INK} />
      <circle cx="43.5" cy="31" r="4" fill={INK} />
    </g>,
  ],
  [
    "Guiño",
    <g key="Guiño">
      <circle cx="23" cy="32" r="4.8" fill={INK} />
      <path d="M36 33h10" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
    </g>,
  ],
  [
    "Serenos",
    <g key="Serenos" stroke={INK} strokeWidth="4.6" strokeLinecap="round">
      <path d="M18 32h9M37 32h9" />
    </g>,
  ],
];

/** Cara de un agente. Parpadea al pasar el cursor y mientras trabaja. */
export function Face({
  look,
  size = 40,
  busy,
  off,
  className,
  label,
}: {
  look: AgentLook;
  size?: number;
  busy?: boolean;
  off?: boolean;
  className?: string;
  /** Si se indica, la cara se anuncia como imagen; si no, es decorativa. */
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("agent-face shrink-0", off && "opacity-45 grayscale", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={SHAPES[look.shape]?.[1] ?? SHAPES[0][1]} fill={COLORS[look.color]?.[1] ?? COLORS[0][1]} />
      <g className={cn("agent-eyes", busy && "agent-busy")}>{EYES[look.eyes]?.[1] ?? EYES[0][1]}</g>
    </svg>
  );
}

/** Cara de un agente guardado (o de una idea): su look o uno fijo derivado del slug. */
export function AgentFace({
  agent,
  ...rest
}: {
  agent: { look?: AgentLook | null; slug?: string; key?: string };
  size?: number;
  busy?: boolean;
  off?: boolean;
  className?: string;
  label?: string;
}) {
  const look = agent.look ?? lookFor(agent.slug ?? agent.key ?? "");
  return <Face look={look} {...rest} />;
}

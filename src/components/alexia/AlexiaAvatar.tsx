"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

export type AlexiaAvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type AlexiaAvatarMood = "idle" | "thinking" | "active";

const SIZE_PX: Record<AlexiaAvatarSize, number> = {
  xs: 20,
  sm: 28,
  md: 36,
  lg: 48,
  xl: 72,
};

/**
 * Personaje abstracto de Alexia: un sello-guijarro índigo con destello de IA
 * y dos cápsulas luminosas que le dan cara.
 * Los degradados usan ids únicos para convivir varias veces en la misma página.
 */
export function AlexiaAvatar({
  size = "md",
  mood = "idle",
  className,
  label = "Alexia",
}: {
  size?: AlexiaAvatarSize;
  mood?: AlexiaAvatarMood;
  className?: string;
  /** Texto accesible. Cadena vacía si el nombre ya está junto al icono. */
  label?: string;
}) {
  const rawId = useId().replace(/:/g, "");
  const fillId = `ax-fill-${rawId}`;
  const shineId = `ax-shine-${rawId}`;
  const px = SIZE_PX[size];
  const decorative = label.length === 0;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : label}
      className={cn("alexia-avatar shrink-0", `is-${mood}`, className)}
    >
      <defs>
        <linearGradient id={fillId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#34508A" />
          <stop offset="0.55" stopColor="#1B2F5B" />
          <stop offset="1" stopColor="#0F1E3D" />
        </linearGradient>
        <linearGradient id={shineId} x1="18" y1="6" x2="40" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F3F6FB" stopOpacity="0.95" />
          <stop offset="1" stopColor="#D6BD80" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g className="alexia-avatar-body">
        {/* Sello redondeado, un poco más ancho abajo, como un guijarro pulido. */}
        <path
          d="M32 4.2c11.6 0 20.8 6.4 23.4 17.2 2.4 10.2-.2 22.4-8.6 29.6C42.4 55.2 37.4 57.6 32 57.6c-5.4 0-10.4-2.4-14.8-6.6-8.4-7.2-11-19.4-8.6-29.6C11.2 10.6 20.4 4.2 32 4.2Z"
          fill={`url(#${fillId})`}
        />
        {/* Faceta superior: destello de IA jurídica. */}
        <path
          d="M18.5 16.5c4.2-6.2 22.8-6.2 27 0-3.6 5.4-23.4 5.4-27 0Z"
          fill={`url(#${shineId})`}
        />
        <ellipse cx="24" cy="14.5" rx="7.5" ry="3.2" fill="#E9EEF7" opacity="0.55" />
        {/* Chispa facetada en la coronilla. */}
        <path
          className="alexia-avatar-spark"
          d="M46.2 9.2 48 13.4 46.2 17.6 44.4 13.4Z"
          fill="#F3F6FB"
        />
        <circle cx="46.2" cy="13.4" r="1.15" fill="#D6BD80" />

        <g className="alexia-avatar-eyes">
          {/* Dos cápsulas, la derecha un poco más alta: mirada amable, no humana. */}
          <rect x="17.2" y="30.2" width="12.4" height="7.2" rx="3.6" fill="#FFFFFF" transform="rotate(-8 23.4 33.8)" />
          <rect x="34.2" y="28.4" width="12.4" height="7.2" rx="3.6" fill="#FFFFFF" transform="rotate(-8 40.4 32)" />
          <circle cx="21.2" cy="32.6" r="1.15" fill="#E9EEF7" opacity="0.9" />
          <circle cx="38.2" cy="30.8" r="1.15" fill="#E9EEF7" opacity="0.9" />
        </g>
      </g>

      <circle
        className="alexia-avatar-ring"
        cx="32"
        cy="32"
        r="30"
        fill="none"
        stroke="#D6BD80"
        strokeWidth="1.4"
        opacity="0"
      />
    </svg>
  );
}

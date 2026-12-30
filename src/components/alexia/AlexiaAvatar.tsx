"use client";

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

/** Personaje abstracto de Alexia: un documento con la esquina doblada y una mirada atenta. */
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
  const px = SIZE_PX[size];
  const decorative = label.length === 0;
  const thinking = mood === "thinking";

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
      <g className="alexia-avatar-body">
        <path
          d="M17 3h25.5L56 15.5V51c0 6-4 10-10 10H17C11 61 7 57 7 51V13C7 7 11 3 17 3Z"
          fill="#2D4A80"
          stroke="#2D4A80"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M41.5 2.5v11c0 2.2 1.3 3.5 3.5 3.5h11.8L41.5 2.5Z" fill="#718BB9" stroke="#718BB9" strokeWidth="1" strokeLinejoin="round" />

        <g className="alexia-avatar-gaze">
          <g className="alexia-avatar-eyes" fill="#F5F0E6">
            <rect x="20.5" y="27" width="7.5" height="17" rx="3.75" />
            <rect x="35" y={thinking ? 25 : 27} width="7.5" height={thinking ? 19 : 17} rx="3.75" />
          </g>
        </g>
      </g>
    </svg>
  );
}

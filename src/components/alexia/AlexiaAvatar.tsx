"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { eyePath, type EyeMood } from "@/lib/tour/eyes";

export type AlexiaAvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type AlexiaAvatarMood = "idle" | "thinking" | "active" | "happy" | "curious";

const SIZE_PX: Record<AlexiaAvatarSize, number> = {
  xs: 20,
  sm: 28,
  md: 36,
  lg: 48,
  xl: 72,
};

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function eyeMoodOf(mood: AlexiaAvatarMood): EyeMood {
  if (mood === "happy") return "happy";
  if (mood === "thinking") return "thinking";
  if (mood === "curious") return "curious";
  return "idle";
}

/** Personaje abstracto de Alexia: un documento con la esquina doblada y una mirada atenta. */
export function AlexiaAvatar({
  size = "md",
  mood = "idle",
  look,
  className,
  label = "Alexia",
}: {
  size?: AlexiaAvatarSize;
  mood?: AlexiaAvatarMood;
  /** Desplazamiento de la mirada, en unidades del viewBox. */
  look?: { x: number; y: number };
  className?: string;
  /** Texto accesible. Cadena vacía si el nombre ya está junto al icono. */
  label?: string;
}) {
  const px = SIZE_PX[size];
  const decorative = label.length === 0;
  const target = eyeMoodOf(mood);
  const [shape, setShape] = useState<{ from: EyeMood; to: EyeMood; t: number }>({ from: target, to: target, t: 1 });
  const shapeRef = useRef(shape);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let started = false;
    const tick = (now: number) => {
      const current = shapeRef.current;
      if (!started) {
        started = true;
        const visual = current.t >= 1 ? current.to : current.from;
        const next = { from: visual, to: target, t: reducedMotion() ? 1 : 0 };
        shapeRef.current = next;
        setShape(next);
        if (next.t < 1) frame = requestAnimationFrame(tick);
        return;
      }
      if (reducedMotion()) {
        const next = { from: target, to: target, t: 1 };
        shapeRef.current = next;
        setShape(next);
        return;
      }
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const next = { from: current.from, to: target, t: Math.min(1, current.t + dt * 7) };
      shapeRef.current = next;
      setShape(next);
      if (next.t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const gazeStyle =
    look && mood !== "thinking"
      ? { transform: `translate(${look.x}px, ${look.y}px)`, transition: reducedMotion() ? undefined : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" }
      : undefined;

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

        <g className="alexia-avatar-gaze" style={gazeStyle}>
          <g className="alexia-avatar-eyes" fill="#F5F0E6">
            <path d={eyePath("left", shape.from, shape.to, shape.t)} />
            <path d={eyePath("right", shape.from, shape.to, shape.t)} />
          </g>
        </g>
      </g>
    </svg>
  );
}

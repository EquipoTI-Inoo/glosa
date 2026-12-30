/** Texto hablado del recorrido y expresión de Alexia mientras acompaña cada paso. */

import type { AlexiaAvatarMood } from "@/components/alexia/AlexiaAvatar";
import type { TourStep } from "@/lib/tour/tours";

export const TYPE_MS = 16;

export function spokenText(step: Pick<TourStep, "title" | "body">, celebrating = false): string {
  if (celebrating) return "Listo. Cuando quieras, lo repites con el botón ?.";
  return step.body;
}

export function typedSlice(text: string, count: number): string {
  return text.slice(0, Math.max(0, Math.min(text.length, count)));
}

export function isTypingComplete(text: string, count: number): boolean {
  return count >= text.length;
}

/** Dirección de la mirada, en unidades del viewBox, hacia el elemento destacado. */
export function lookToward(
  avatar: { x: number; y: number },
  target: { x: number; y: number } | null,
): { x: number; y: number } {
  if (!target) return { x: 0, y: 0 };
  const dx = target.x - avatar.x;
  const dy = target.y - avatar.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: (dx / len) * 3.2, y: (dy / len) * 2.8 };
}

export function speakingMood(input: {
  celebrating: boolean;
  greeting: boolean;
  typing: boolean;
  hasTarget: boolean;
  hover: boolean;
}): AlexiaAvatarMood {
  if (input.celebrating || input.greeting || input.hover) return "happy";
  if (input.typing && !input.hasTarget) return "thinking";
  if (input.hasTarget) return "curious";
  if (input.typing) return "thinking";
  return "idle";
}

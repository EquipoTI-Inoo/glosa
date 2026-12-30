/** Utilidades de movimiento del recorrido: interpolación, resorte y colocación de la tarjeta. */

export type Rect = { top: number; left: number; width: number; height: number };

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function lerpRect(from: Rect, to: Rect, t: number): Rect {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    top: mix(from.top, to.top),
    left: mix(from.left, to.left),
    width: mix(from.width, to.width),
    height: mix(from.height, to.height),
  };
}

export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** Un paso de resorte. `dt` va en segundos. */
export function springStep(
  pos: number,
  vel: number,
  target: number,
  dt: number,
  stiffness = 168,
  damping = 22,
): { pos: number; vel: number } {
  const acc = -stiffness * (pos - target) - damping * vel;
  const nextVel = vel + acc * dt;
  return { pos: pos + nextVel * dt, vel: nextVel };
}

export function isTourShortcut(event: KeyboardEvent, shortcut: "mod+k"): boolean {
  if (shortcut !== "mod+k") return false;
  return (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
}

export function placeCard(
  rect: Rect | null,
  viewport: { w: number; h: number },
  card: { w: number; h: number },
): { top: number; left: number } {
  const margin = 12;
  const gap = 14;
  const clampX = (x: number) => Math.min(Math.max(margin, x), Math.max(margin, viewport.w - card.w - margin));
  const clampY = (y: number) => Math.min(Math.max(margin, y), Math.max(margin, viewport.h - card.h - margin));
  if (!rect) {
    return { top: clampY(viewport.h / 2 - card.h / 2), left: clampX(viewport.w / 2 - card.w / 2) };
  }
  const candidates = [
    { left: clampX(rect.left), top: rect.top + rect.height + gap },
    { left: clampX(rect.left), top: rect.top - card.h - gap },
    { left: rect.left + rect.width + gap, top: clampY(rect.top) },
    { left: rect.left - card.w - gap, top: clampY(rect.top) },
    { left: clampX(rect.left + rect.width - card.w), top: rect.top + rect.height + gap },
    { left: clampX(rect.left + rect.width - card.w), top: rect.top - card.h - gap },
  ];
  const fits = (c: { left: number; top: number }) =>
    c.left >= margin && c.top >= margin && c.left + card.w <= viewport.w - margin && c.top + card.h <= viewport.h - margin;
  const overlaps = (c: { left: number; top: number }) =>
    c.left < rect.left + rect.width &&
    c.left + card.w > rect.left &&
    c.top < rect.top + rect.height &&
    c.top + card.h > rect.top;
  const picked = candidates.find((c) => fits(c) && !overlaps(c));
  if (picked) return picked;
  const above = { left: clampX(rect.left), top: rect.top - card.h - gap };
  if (above.top >= margin) return above;
  const below = { left: clampX(rect.left), top: rect.top + rect.height + gap };
  if (below.top + card.h <= viewport.h - margin) return below;
  return { left: clampX(viewport.w - card.w - margin), top: clampY(viewport.h - card.h - margin) };
}

export function cardOverlaps(card: { left: number; top: number; w: number; h: number }, rect: Rect | null): boolean {
  if (!rect) return false;
  return card.left < rect.left + rect.width && card.left + card.w > rect.left && card.top < rect.top + rect.height && card.top + card.h > rect.top;
}

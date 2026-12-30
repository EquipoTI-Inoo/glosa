const SKIP = new Set([
  "de", "del", "la", "las", "los", "el", "y", "e", "&", "en", "s.a.c.", "s.a.c", "sac", "s.a.", "s.a", "sa",
  "s.r.l.", "srl", "e.i.r.l.", "eirl", "s.civil", "s.", "civil", "r.", "l.", "ltda.", "inc.", "corp.",
]);

/** Iniciales sobrias para el avatar sin logo: «Inversiones Andinas del Pacífico S.A.C.» → «IA». */
export function initialsOf(name: string): string {
  const words = name
    .split(/[\s,]+/)
    .map((word) => word.trim())
    .filter((word) => word && !SKIP.has(word.toLowerCase()) && /[\p{L}\p{N}]/u.test(word));
  const letters = words.slice(0, 2).map((word) => (word.match(/[\p{L}\p{N}]/u)?.[0] ?? "").toUpperCase());
  return letters.join("") || "·";
}

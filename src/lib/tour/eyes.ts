/** Formas de los ojos de Alexia y mezcla suave entre expresiones. Sin boca. */

export type EyeMood = "idle" | "thinking" | "curious" | "happy";

const SHAPES: Record<EyeMood, { left: string; right: string }> = {
  idle: {
    left: "M20.5 35.5 C20.5 30.8 22.2 27 24.25 27 C26.3 27 28 30.8 28 35.5 C28 40.2 26.3 44 24.25 44 C22.2 44 20.5 40.2 20.5 35.5 Z",
    right: "M35 35.5 C35 30.8 36.7 27 38.75 27 C40.8 27 42.5 30.8 42.5 35.5 C42.5 40.2 40.8 44 38.75 44 C36.7 44 35 40.2 35 35.5 Z",
  },
  thinking: {
    left: "M20.5 35.5 C20.5 30.8 22.2 27 24.25 27 C26.3 27 28 30.8 28 35.5 C28 40.2 26.3 44 24.25 44 C22.2 44 20.5 40.2 20.5 35.5 Z",
    right: "M35 34.5 C35 29.2 36.7 25 38.75 25 C40.8 25 42.5 29.2 42.5 34.5 C42.5 39.8 40.8 44 38.75 44 C36.7 44 35 39.8 35 34.5 Z",
  },
  curious: {
    left: "M19.8 35.2 C19.8 29.6 21.8 25.6 24.25 25.6 C26.7 25.6 28.7 29.6 28.7 35.2 C28.7 40.8 26.7 44.6 24.25 44.6 C21.8 44.6 19.8 40.8 19.8 35.2 Z",
    right: "M34.3 35.2 C34.3 29.6 36.3 25.6 38.75 25.6 C41.2 25.6 43.2 29.6 43.2 35.2 C43.2 40.8 41.2 44.6 38.75 44.6 C36.3 44.6 34.3 40.8 34.3 35.2 Z",
  },
  happy: {
    left: "M19.4 37.6 C20.6 33.2 22.4 31.6 24.25 31.4 C26.1 31.6 27.9 33.2 29.1 37.6 C27.6 35.4 26 34.6 24.25 34.5 C22.5 34.6 20.9 35.4 19.4 37.6 Z",
    right: "M33.9 37.6 C35.1 33.2 36.9 31.6 38.75 31.4 C40.6 31.6 42.4 33.2 43.6 37.6 C42.1 35.4 40.5 34.6 38.75 34.5 C37 34.6 35.4 35.4 33.9 37.6 Z",
  },
};

function nums(d: string): number[] {
  return (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
}

function paint(template: string, values: number[]): string {
  let i = 0;
  return template.replace(/-?\d*\.?\d+/g, () => {
    const value = values[i++] ?? 0;
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  });
}

export function eyePath(side: "left" | "right", from: EyeMood, to: EyeMood, t: number): string {
  const start = SHAPES[from][side];
  const end = SHAPES[to][side];
  const a = nums(start);
  const b = nums(end);
  const mixed = a.map((value, index) => value + ((b[index] ?? value) - value) * t);
  return paint(start, mixed);
}

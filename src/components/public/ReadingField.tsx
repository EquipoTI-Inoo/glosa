"use client";

import { useEffect, useRef } from "react";

type Word = { x: number; y: number; w: number };
type Zone = { l: number; r: number; t: number; b: number };
/** Un pasaje y su fuente: se encienden en su sitio, unidos por un hilo. */
type Quote = { from: Word[]; to: Word[]; born: number };

const ROW = 40;
const THICK = 3;
const LIFE = 11000;
const EVERY = 7500;
const BLUE = [110, 165, 255];
const GOLD = [226, 186, 104];

/** Generador fijo: el mismo texto en cada visita. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/**
 * Fondo de las cabeceras: los renglones de un documento, quietos. Cada pocos segundos un pasaje se
 * enciende despacio y un hilo lo une con su fuente. Nada se desplaza ni sigue al cursor: los
 * barridos de luz mareaban. Detrás de un elemento [data-quiet] no se enciende nada.
 */
export function ReadingField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = document.createElement("canvas");
    let passages: Word[][] = [];
    let zones: Zone[] = [];
    let quotes: Quote[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let next = 0;
    let visible = true;
    const random = seeded(29733);

    function layout() {
      const box = canvas!.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      for (const c of [canvas!, base]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      zones = Array.from(host!.querySelectorAll("[data-quiet]")).map((el) => {
        const r = el.getBoundingClientRect();
        return { l: r.left - box.left - 20, r: r.right - box.left + 20, t: r.top - box.top - 14, b: r.bottom - box.top + 14 };
      });
      const b = base.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = "#FFFFFF";
      const place = seeded(1984);
      passages = [];
      for (let y = ROW; y < height; y += ROW) {
        // Sangrías y finales de párrafo, para que se lea como un documento.
        const end = place() < 0.2 ? width * (0.35 + place() * 0.4) : width;
        let run: Word[] = [];
        for (let x = place() * 30 - 20; x < end; ) {
          const w = 14 + place() * 62;
          const quiet = zones.some((z) => x + w > z.l && x < z.r && y > z.t && y < z.b);
          b.globalAlpha = quiet ? 0.016 : 0.055;
          b.beginPath();
          b.roundRect(x, y, w, THICK, THICK / 2);
          b.fill();
          // Solo cuentan los renglones a plena vista: la máscara apaga los bordes.
          if (quiet || x < 16 || x + w > width - 16 || y < 60 || y > height - 120) run = [];
          else {
            run.push({ x, y, w });
            if (run.length === 3) {
              passages.push(run);
              run = [];
            }
          }
          x += w + 9;
        }
      }
      quotes = [];
    }

    function light(words: Word[], level: number, mix: number) {
      if (level <= 0) return;
      const [r, g, b] = BLUE.map((v, i) => Math.round(v + (GOLD[i] - v) * mix));
      ctx!.globalAlpha = level * 0.7;
      ctx!.fillStyle = `rgb(${r},${g},${b})`;
      for (const word of words) {
        ctx!.beginPath();
        ctx!.roundRect(word.x, word.y, word.w, THICK, THICK / 2);
        ctx!.fill();
      }
    }

    /** El hilo sale del final del pasaje, baja o sube y entra en su fuente. */
    function path(from: Word[], to: Word[]) {
      const x1 = from[1].x + from[1].w / 2;
      const x2 = to[1].x + to[1].w / 2;
      return { x1, y1: from[1].y + THICK / 2, x2, y2: to[1].y + THICK / 2 };
    }

    function draw(now: number) {
      ctx!.clearRect(0, 0, width, height);
      ctx!.globalAlpha = 1;
      ctx!.drawImage(base, 0, 0, width, height);
      for (const q of quotes) {
        const age = now - q.born;
        const out = 1 - ease((age - 7500) / 3500);
        // Recién encendido es azul; después se enfría en dorado.
        light(q.from, ease(age / 2400) * out, ease((age - 3500) / 4000));
        light(q.to, ease((age - 3200) / 2400) * out, ease((age - 6000) / 4000));
        const reach = ease((age - 1600) / 2400);
        if (!reach) continue;
        const { x1, y1, x2, y2 } = path(q.from, q.to);
        const length = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        ctx!.globalAlpha = 0.34 * out;
        ctx!.strokeStyle = "#8FB4FF";
        ctx!.lineWidth = 1;
        ctx!.setLineDash([length * reach, length]);
        ctx!.beginPath();
        ctx!.moveTo(x1, y1);
        ctx!.lineTo(x1, y2);
        ctx!.lineTo(x2, y2);
        ctx!.stroke();
        ctx!.setLineDash([]);
      }
    }

    /** Ninguno de los dos tramos del hilo puede pisar un texto. */
    function clear(from: Word[], to: Word[]) {
      const { x1, y1, x2, y2 } = path(from, to);
      return !zones.some(
        (z) =>
          (x1 > z.l && x1 < z.r && Math.max(y1, y2) > z.t && Math.min(y1, y2) < z.b) ||
          (y2 > z.t && y2 < z.b && Math.max(x1, x2) > z.l && Math.min(x1, x2) < z.r),
      );
    }

    function quote(now: number) {
      const pairs: [Word[], Word[]][] = [];
      for (const from of passages) {
        for (const to of passages) {
          const { x1, y1, x2, y2 } = path(from, to);
          const dx = Math.abs(x2 - x1);
          const dy = Math.abs(y2 - y1);
          if (dy >= ROW && dy <= ROW * 4 && dx > 90 && dx < 340 && clear(from, to)) pairs.push([from, to]);
        }
      }
      const pair = pairs[Math.floor(random() * pairs.length)];
      if (pair) quotes.push({ from: pair[0], to: pair[1], born: now });
    }

    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 30) return;
      last = now;
      quotes = quotes.filter((q) => now - q.born < LIFE);
      if (now > next) {
        quote(now);
        next = now + EVERY;
      }
      draw(now);
    }

    function play() {
      if (still || frame) return;
      frame = requestAnimationFrame(tick);
    }

    function paint() {
      layout();
      next = 0;
      if (!width) return;
      // Con movimiento reducido, una sola imagen quieta con el hilo ya tendido.
      if (still) quote(0);
      draw(still ? 6000 : 0);
    }

    const resize = new ResizeObserver(paint);
    resize.observe(host);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
    });
    view.observe(canvas);
    document.addEventListener("visibilitychange", play);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", play);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className ?? "reading-field"} />;
}

"use client";

import { useEffect, useRef } from "react";

type Word = { x: number; y: number; w: number; row: number; quiet: boolean; heat: number };
type Reader = { row: number; x: number; speed: number };
type Zone = { l: number; r: number; t: number; b: number };
type Thread = { from: Word; to: Word; born: number };

const ROW = 26;
const THICK = 3;
const THREAD_LIFE = 3600;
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

/**
 * Fondo de las cabeceras: una página de renglones que Alexia va leyendo. La luz recorre cada línea
 * en azul, se enfría en dorado y, de vez en cuando, un hilo une dos pasajes: una cita y su fuente.
 * Los renglones bajo un elemento [data-quiet] quedan apagados para no estorbar la lectura.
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
    let words: Word[] = [];
    let rows: Word[][] = [];
    let zones: Zone[] = [];
    let readers: Reader[] = [];
    let threads: Thread[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let nextThread = 0;
    let visible = true;
    const pointer = { x: -999, y: -999 };
    const random = seeded(29733);

    function layout() {
      const box = canvas!.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
      const place = seeded(1984);
      words = [];
      rows = [];
      for (let y = ROW; y < height; y += ROW) {
        const row: Word[] = [];
        // Un renglón en blanco separa los párrafos.
        if (rows.length % 6 === 5) {
          rows.push(row);
          continue;
        }
        // Sangrías y finales de párrafo, para que se lea como un documento.
        const end = place() < 0.2 ? width * (0.35 + place() * 0.4) : width;
        for (let x = place() * 30 - 20; x < end; ) {
          const w = 14 + place() * 62;
          const quiet = zones.some((z) => x + w > z.l && x < z.r && y > z.t && y < z.b);
          const word = { x, y, w, row: rows.length, quiet, heat: 0 };
          row.push(word);
          words.push(word);
          x += w + 9;
        }
        rows.push(row);
      }
      const b = base.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = "#FFFFFF";
      for (const word of words) {
        b.globalAlpha = word.quiet ? 0.022 : 0.075;
        b.beginPath();
        b.roundRect(word.x, word.y, word.w, THICK, THICK / 2);
        b.fill();
      }
      readers = Array.from({ length: Math.max(3, Math.round(rows.length / 4)) }, () => ({
        row: Math.floor(random() * rows.length),
        x: random() * width,
        speed: 260 + random() * 220,
      }));
      threads = [];
    }

    function star(x: number, y: number, r: number) {
      ctx!.beginPath();
      ctx!.moveTo(x, y - r);
      ctx!.quadraticCurveTo(x, y, x + r, y);
      ctx!.quadraticCurveTo(x, y, x, y + r);
      ctx!.quadraticCurveTo(x, y, x - r, y);
      ctx!.quadraticCurveTo(x, y, x, y - r);
      ctx!.fill();
    }

    function draw(now: number) {
      ctx!.clearRect(0, 0, width, height);
      ctx!.globalAlpha = 1;
      ctx!.drawImage(base, 0, 0, width, height);
      for (const word of words) {
        if (word.heat < 0.02) continue;
        // Recién leído es azul; al enfriarse pasa a dorado.
        const mix = Math.min(1, Math.max(0, (0.78 - word.heat) / 0.45));
        const [r, g, bl] = BLUE.map((v, i) => Math.round(v + (GOLD[i] - v) * mix));
        ctx!.globalAlpha = Math.min(1, word.heat * 1.15) * (word.quiet ? 0.1 : 0.9);
        ctx!.fillStyle = `rgb(${r},${g},${bl})`;
        ctx!.beginPath();
        ctx!.roundRect(word.x, word.y, word.w, THICK, THICK / 2);
        ctx!.fill();
      }
      for (const t of threads) {
        const age = (now - t.born) / THREAD_LIFE;
        const reach = Math.min(1, age / 0.22);
        const fade = age > 0.7 ? 1 - (age - 0.7) / 0.3 : 1;
        const x1 = t.from.x + t.from.w / 2;
        const y1 = t.from.y + THICK / 2;
        const x2 = t.to.x + t.to.w / 2;
        const y2 = t.to.y + THICK / 2;
        const length = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        const eased = 1 - (1 - reach) ** 3;
        ctx!.globalAlpha = 0.75 * Math.max(0, fade);
        ctx!.strokeStyle = "#8FB4FF";
        ctx!.lineWidth = 1.25;
        ctx!.setLineDash([length * eased, length]);
        ctx!.beginPath();
        ctx!.moveTo(x1, y1);
        ctx!.lineTo(x1, y2);
        ctx!.lineTo(x2, y2);
        ctx!.stroke();
        ctx!.setLineDash([]);
        if (reach === 1) {
          ctx!.globalAlpha = Math.max(0, fade);
          ctx!.fillStyle = "#CFE0FF";
          star(x2, y2, 9);
        }
      }
    }

    /** El hilo baja y luego gira: ninguno de los dos tramos puede pisar un texto. */
    function clear(a: Word, b: Word) {
      const x1 = a.x + a.w / 2;
      const x2 = b.x + b.w / 2;
      return !zones.some(
        (z) =>
          (x1 > z.l && x1 < z.r && Math.max(a.y, b.y) > z.t && Math.min(a.y, b.y) < z.b) ||
          (b.y > z.t && b.y < z.b && Math.max(x1, x2) > z.l && Math.min(x1, x2) < z.r),
      );
    }

    function link(now: number) {
      const open = words.filter((w) => !w.quiet && w.heat > 0.5 && w.x > 20 && w.x + w.w < width - 20);
      const from = open[Math.floor(random() * open.length)];
      if (!from) return;
      const near = words.filter((w) => {
        const dr = Math.abs(w.row - from.row);
        return !w.quiet && dr >= 2 && dr <= 7 && Math.abs(w.x - from.x) > 50 && Math.abs(w.x - from.x) < 260 && w.x > 20 && w.x + w.w < width - 20 && clear(from, w);
      });
      const to = near[Math.floor(random() * near.length)];
      if (to) threads.push({ from, to, born: now });
    }

    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 30) return;
      const dt = Math.min(80, now - last) / 1000;
      last = now;
      const cool = Math.exp(-dt / 1.5);
      for (const word of words) {
        word.heat *= cool;
        const dx = Math.max(word.x - pointer.x, 0, pointer.x - word.x - word.w);
        const d = Math.hypot(dx, word.y - pointer.y);
        if (d < 120) word.heat = Math.max(word.heat, (1 - d / 120) * 0.85);
      }
      for (const reader of readers) {
        const before = reader.x;
        reader.x += reader.speed * dt;
        for (const word of rows[reader.row] ?? []) if (word.x < reader.x && word.x + word.w > before) word.heat = 1;
        if (reader.x > width) {
          reader.x = -40;
          reader.row = (reader.row + 1 + Math.floor(random() * 4)) % rows.length;
        }
      }
      threads = threads.filter((t) => now - t.born < THREAD_LIFE);
      for (const t of threads) {
        t.from.heat = Math.max(t.from.heat, 0.8);
        if (now - t.born > THREAD_LIFE * 0.22) t.to.heat = Math.max(t.to.heat, 0.8);
      }
      if (now > nextThread) {
        link(now);
        nextThread = now + 800 + random() * 700;
      }
      draw(now);
    }

    function play() {
      if (still || frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    /** Con movimiento reducido, una sola imagen quieta a media lectura. */
    function paint() {
      layout();
      if (!still || !rows.length) return;
      for (const reader of readers) for (const word of rows[reader.row]) word.heat = Math.max(0, 1 - Math.abs(reader.x - word.x) / 320);
      link(0);
      draw(THREAD_LIFE * 0.5);
    }

    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -999;
    };

    paint();
    play();
    const resize = new ResizeObserver(paint);
    resize.observe(host);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
    });
    view.observe(canvas);
    document.addEventListener("visibilitychange", play);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", play);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className ?? "reading-field"} />;
}

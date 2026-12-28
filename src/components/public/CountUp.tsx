"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "@/components/public/hooks";

/** Cuenta ascendente una sola vez. El valor final ya está en el HTML del servidor. */
export function CountUp({ value, format = (n) => n.toLocaleString("en-US") }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const done = useRef(false);

  useEffect(() => {
    if (!inView || reduced || done.current) return;
    done.current = true;
    const start = performance.now();
    const duration = 1200;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, value]);

  return (
    <span ref={ref} className="tabular-nums" aria-label={format(value)}>
      <span aria-hidden="true">{format(shown)}</span>
    </span>
  );
}

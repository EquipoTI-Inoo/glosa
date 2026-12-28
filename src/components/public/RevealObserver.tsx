"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Revela suavemente los bloques [data-reveal] que están bajo el pliegue.
 * Sin JS (o con prefers-reduced-motion) el contenido queda visible: solo se
 * ocultan elementos fuera del viewport inicial, y solo con transform/opacity.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js-reveal");
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.reveal-in)"));
    const vh = window.innerHeight;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add("reveal-in");
          el.classList.remove("reveal-pending");
          observer.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      if (rect.top > vh) {
        el.classList.add("reveal-pending");
        observer.observe(el);
      } else {
        el.classList.add("reveal-in");
      }
    }
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}

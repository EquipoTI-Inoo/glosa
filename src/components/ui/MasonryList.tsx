"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./MasonryList.module.css";

const GAP = 12;

/**
 * Columnas independientes de altura natural.
 * Cada tarjeta va a la columna más corta (la de la izquierda si hay empate).
 * El DOM conserva el orden original para que Tab y los lectores de pantalla
 * recorran las tarjetas en el mismo orden de la lista.
 */
export function MasonryList({ children, className }: { children?: ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const layoutRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;

    const tablet = window.matchMedia("(min-width: 48rem)");
    const desktop = window.matchMedia("(min-width: 80rem)");

    const layout = () => {
      const items = Array.from(list.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
      if (!items.length) {
        list.style.height = "";
        list.removeAttribute("data-ready");
        return;
      }

      const count = desktop.matches ? 3 : tablet.matches ? 2 : 1;
      const total = list.getBoundingClientRect().width;
      if (total <= 0) return;
      const width = (total - GAP * (count - 1)) / count;

      list.setAttribute("data-ready", "");
      for (const item of items) item.style.width = `${width}px`;

      // Leer todas las alturas antes de escribir las posiciones.
      const heights = items.map((item) => item.getBoundingClientRect().height);
      const bottoms = Array<number>(count).fill(0);

      items.forEach((item, index) => {
        let column = 0;
        for (let c = 1; c < count; c++) {
          if (bottoms[c] < bottoms[column] - 0.5) column = c;
        }
        const top = bottoms[column];
        item.style.left = `${column * (width + GAP)}px`;
        item.style.top = `${top}px`;
        bottoms[column] = top + heights[index] + GAP;
      });

      list.style.height = `${Math.max(0, Math.max(...bottoms) - GAP)}px`;
    };

    const observer = new ResizeObserver(() => layout());
    let observed = new Set<Element>();
    const sync = () => {
      const current = new Set<Element>([list, ...Array.from(list.children)]);
      for (const element of observed) {
        if (!current.has(element)) observer.unobserve(element);
      }
      for (const element of current) {
        if (!observed.has(element)) observer.observe(element);
      }
      observed = current;
      layout();
    };

    layoutRef.current = sync;
    sync();
    tablet.addEventListener("change", layout);
    desktop.addEventListener("change", layout);

    return () => {
      observer.disconnect();
      tablet.removeEventListener("change", layout);
      desktop.removeEventListener("change", layout);
      layoutRef.current = null;
    };
  }, []);

  // Los filtros, la búsqueda y las actualizaciones pueden cambiar las tarjetas.
  useLayoutEffect(() => {
    layoutRef.current?.();
  });

  return (
    <ul ref={ref} className={cn("mt-5", styles.list, className)}>
      {children}
    </ul>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Filtra el directorio que ya está en el HTML del servidor ([data-entity] con
 * data-search). No recibe la lista como props para no duplicar el contenido.
 */
export function DirectorySearch({ targetId, total }: { targetId: string; total: number }) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(total);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const root = document.getElementById(targetId);
      if (!root) return;
      const tokens = fold(query).split(/\s+/).filter(Boolean);
      let visible = 0;
      root.querySelectorAll<HTMLElement>("[data-letter-group]").forEach((group) => {
        let groupVisible = 0;
        group.querySelectorAll<HTMLElement>("[data-entity]").forEach((el) => {
          const hay = el.dataset.search ?? "";
          const show = tokens.every((t) => hay.includes(t));
          el.hidden = !show;
          if (show) groupVisible++;
        });
        group.hidden = groupVisible === 0;
        visible += groupVisible;
      });
      setCount(visible);
    }, 120);
    return () => window.clearTimeout(timer.current);
  }, [query, targetId]);

  return (
    <div>
      <label htmlFor={inputId} className="font-display text-[14px] font-semibold">Buscar entidades</label>
      <div className="relative mt-2">
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 pub-ink-3" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Por ejemplo: Tribunal Fiscal, SUNAT o municipalidad de Arequipa"
          className="w-full rounded-[14px] border pub-line bg-white py-3 pl-11 pr-11 text-[15px] text-[#111D36] outline-none focus:border-[#1B2F5B] focus:ring-2 focus:ring-[#1B2F5B]/20"
          aria-describedby={`${inputId}-count`}
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda" className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-[8px] text-[#434B5B] hover:bg-[#E8EDF5]">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <p id={`${inputId}-count`} className="mt-2 text-[13px] pub-ink-3" aria-live="polite">
        {query ? `${count.toLocaleString("en-US")} de ${total.toLocaleString("en-US")} entidades` : `${total.toLocaleString("en-US")} entidades en el directorio`}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/** Filtra las tarjetas del índice (ya renderizadas en el servidor) por categoría o etiqueta. */
export function BlogFilters({ targetId, categories, tags }: { targetId: string; categories: string[]; tags: string[] }) {
  const [filter, setFilterState] = useState<{ kind: "all" | "category" | "tag"; value: string }>({ kind: "all", value: "" });
  const [count, setCount] = useState<number | null>(null);

  function setFilter(next: { kind: "all" | "category" | "tag"; value: string }) {
    setFilterState(next);
    const root = document.getElementById(targetId);
    if (!root) return;
    let visible = 0;
    root.querySelectorAll<HTMLElement>("[data-post]").forEach((el) => {
      const show =
        next.kind === "all" ||
        (next.kind === "category" && el.dataset.category === next.value) ||
        (next.kind === "tag" && (el.dataset.tags ?? "").split("|").includes(next.value));
      el.hidden = !show;
      if (show) visible++;
    });
    setCount(visible);
  }

  const btn = (active: boolean) =>
    cn(
      "rounded-[10px] border px-3 py-1.5 text-[14px] font-semibold transition",
      active ? "border-[#1B2F5B] bg-[#1B2F5B] text-white" : "pub-line bg-[var(--p-card)] pub-ink hover:bg-[var(--p-lav)]",
    );

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={filter.kind === "all"} onClick={() => setFilter({ kind: "all", value: "" })} className={btn(filter.kind === "all")}>
          Todos
        </button>
        {categories.map((c) => {
          const active = filter.kind === "category" && filter.value === c;
          return (
            <button key={c} type="button" aria-pressed={active} onClick={() => setFilter({ kind: "category", value: c })} className={btn(active)}>
              {c}
            </button>
          );
        })}
      </div>
      <div role="group" aria-label="Filtrar por etiqueta" className="flex flex-wrap gap-1.5">
        {tags.map((t) => {
          const active = filter.kind === "tag" && filter.value === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(active ? { kind: "all", value: "" } : { kind: "tag", value: t })}
              className={cn("rounded-[8px] px-2 py-1 text-[12.5px] transition", active ? "bg-[#111D36] text-white" : "pub-chip hover:opacity-80")}
            >
              #{t}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] pub-ink-3" aria-live="polite">
        {count === null || filter.kind === "all" ? "" : `${count} ${count === 1 ? "artículo" : "artículos"}`}
      </p>
    </div>
  );
}

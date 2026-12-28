"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LegalSource } from "@/lib/sources/catalog";
import { cn } from "@/lib/cn";

const ROW = 56;
const OVERSCAN = 8;

export function VirtualSourceList({
  sources,
  selected,
  onToggle,
  className,
}: {
  sources: LegalSource[];
  selected: (name: string) => boolean;
  onToggle: (name: string) => void;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(480);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.clientHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Al cambiar filtros, volver al inicio de la lista (solo este contenedor, no la página).
  const [seenSources, setSeenSources] = useState(sources);
  if (seenSources !== sources) {
    setSeenSources(sources);
    setScrollTop(0);
  }
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [sources]);

  const start = Math.max(0, Math.floor(scrollTop / ROW) - OVERSCAN);
  const visible = Math.ceil(height / ROW) + OVERSCAN * 2;
  const slice = useMemo(() => sources.slice(start, start + visible), [sources, start, visible]);

  return (
    <div
      ref={scroller}
      className={cn("min-h-0 flex-1 overflow-y-auto", className)}
      onScroll={(event) => {
        setScrollTop(event.currentTarget.scrollTop);
        setHeight(event.currentTarget.clientHeight);
      }}
    >
      <div style={{ height: sources.length * ROW, position: "relative" }}>
        {slice.map((source, index) => {
          const top = (start + index) * ROW;
          const checked = selected(source.name);
          return (
            <label
              key={source.id}
              className="absolute inset-x-0 flex items-center gap-3 border-b border-border px-3"
              style={{ top, height: ROW }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(source.name)}
                aria-label={`Seleccionar ${source.name}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{source.name}</span>
                <span className="block truncate text-xs text-ink-2">{source.category}</span>
              </span>
              {source.officialUrl ? (
                <a
                  href={source.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-xs text-tinta underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  Sitio oficial
                </a>
              ) : null}
            </label>
          );
        })}
      </div>
    </div>
  );
}

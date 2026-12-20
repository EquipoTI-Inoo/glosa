"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { brand } from "@/lib/brand";
import { useWorkspace } from "@/lib/store/workspace";

export function SourcePanel() {
  const pathname = usePathname();
  const { source, setSource } = useWorkspace();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const [seenId, setSeenId] = useState<string | null>(null);
  const sourceId = source?.id ?? null;
  if (sourceId !== seenId) {
    setSeenId(sourceId);
    setOpenedOn(source ? pathname : null);
  }
  if (!source || openedOn !== pathname) return null;

  return (
    <aside
      className="no-print fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-line bg-surface lg:static lg:max-w-sm"
      aria-label="Fuente citada"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Fuente verificable
          </p>
          <h2 className="mt-1 font-serif text-xl leading-snug">{source.title}</h2>
        </div>
        <button
          type="button"
          className="rounded-md p-2 hover:bg-surface-2"
          onClick={() => setSource(null)}
          aria-label="Cerrar panel de fuente"
        >
          <X size={16} />
        </button>
      </div>
      <div className="space-y-4 overflow-y-auto px-4 py-4 text-sm">
        <p className="text-muted">{source.locator}</p>
        <blockquote className="border-l-2 border-accent pl-3 font-serif text-base leading-relaxed">
          {source.excerpt}
        </blockquote>
        {source.url && (
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-accent underline"
          >
            Abrir fuente oficial
          </a>
        )}
        <p className="text-xs text-muted">{brand.demoNotice}</p>
      </div>
    </aside>
  );
}

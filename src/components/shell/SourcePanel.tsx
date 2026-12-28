"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ExternalLink, X } from "lucide-react";
import { brand } from "@/lib/brand";
import { sourceLink } from "@/lib/sources/links";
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
  const link = sourceLink({ url: source.url, demo: source.demo, caseNumber: source.label });
  const reference = `${source.title}. ${source.locator}.`;

  return (
    <aside
      className="no-print fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-line bg-surface lg:static lg:max-w-sm"
      aria-label="Fuente citada"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <p className="text-[12px] font-medium text-ink-2">
            {source.demo ? "Ficha de demostración" : "Fuente citada"}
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
        <p className="text-ink-2">{source.locator}</p>
        <blockquote className="border-l-2 border-accent pl-3 font-serif text-base leading-relaxed">
          {source.excerpt}
        </blockquote>
        <section aria-labelledby="fuente-referencia" className="rounded-[12px] border border-line bg-bg p-3">
          <h3 id="fuente-referencia" className="text-[12px] font-semibold text-ink-2">
            Ficha y referencia verificable
          </h3>
          <p className="mt-1 break-words font-mono text-[12px] text-ink">{reference}</p>
          <button
            type="button"
            className="mt-2 rounded-md border border-line px-2.5 py-1 text-xs hover:bg-surface-2"
            onClick={() => void navigator.clipboard?.writeText(reference)}
          >
            Copiar referencia
          </button>
        </section>
        {link && (
          <div className="space-y-1.5">
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm text-tinta hover:bg-surface-2"
            >
              {link.label}
              <ExternalLink size={13} aria-hidden="true" />
              <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
            <p className="text-xs leading-5 text-ink-2">{link.note}</p>
          </div>
        )}
        {source.demo !== false && <p className="text-xs text-ink-2">{brand.demoNotice}</p>}
      </div>
    </aside>
  );
}

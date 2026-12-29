"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Maximize2 } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { useWorkspace } from "@/lib/store/workspace";

/**
 * Botón flotante cuando Alexia está minimizada. Un clic reabre el panel;
 * el acceso secundario lleva al chat completo. No aparece en /chat, donde
 * la conversación ya está a la vista.
 */
export function AlexiaFab() {
  const pathname = usePathname();
  const { askBarHidden, alexiaOpen, setAskBarHidden, setAlexiaOpen } = useWorkspace();

  if (!askBarHidden || alexiaOpen || pathname.startsWith("/chat")) return null;

  function reopen() {
    setAskBarHidden(false);
    setAlexiaOpen(true);
  }

  return (
    <div className="pointer-events-none fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 flex items-end gap-2 sm:right-5">
      <Link
        href="/chat"
        title="Abrir chat completo"
        aria-label="Abrir chat completo"
        className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-ink-2 shadow-md transition hover:bg-surface-2 hover:text-ink"
      >
        <Maximize2 size={16} aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={reopen}
        title="Abrir Alexia"
        aria-label="Abrir Alexia"
        className="group pointer-events-auto relative inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#7C5CFF]/35 bg-card shadow-[0_12px_28px_-12px_rgba(91,61,245,0.55)] ring-2 ring-[#C4B5FD]/50 transition hover:ring-[#7C5CFF]/70"
      >
        <AlexiaAvatar size="md" mood="idle" label="" />
        <span className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-md bg-[#1B1626] px-2 py-1 text-[12px] font-medium text-white opacity-0 shadow-md transition group-hover:opacity-100 group-focus-visible:opacity-100">
          Abrir Alexia
        </span>
      </button>
    </div>
  );
}

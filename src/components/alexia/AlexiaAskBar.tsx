"use client";

import { FormEvent, useState } from "react";
import { usePathname } from "next/navigation";
import { AlexiaMark } from "@/components/brand/Logo";
import { alexiaSuggestions, shouldHideAskBar } from "@/lib/alexia/suggestions";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

export function AlexiaAskBar() {
  const pathname = usePathname();
  const {
    activeMatter,
    alexiaOpen,
    askBarHidden,
    setAlexiaOpen,
    setPendingPrompt,
  } = useWorkspace();
  const [draft, setDraft] = useState("");

  if (askBarHidden || alexiaOpen || shouldHideAskBar(pathname)) return null;

  function openWith(text?: string) {
    if (text?.trim()) setPendingPrompt(text.trim());
    setAlexiaOpen(true);
    setDraft("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    openWith(draft);
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:bottom-5">
      <form
        onSubmit={onSubmit}
        className="pointer-events-auto flex w-full max-w-[720px] items-center gap-2 rounded-full border border-[#6D3BE6]/25 bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur-md"
      >
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          onClick={() => openWith()}
          aria-label="Abrir Alexia"
        >
          <AlexiaMark size="sm" />
        </button>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Pregunta lo que quieras a Alexia…"
          aria-label="Pregunta para Alexia"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
        />
        <span
          className="hidden max-w-[240px] truncate rounded-full bg-[#F1ECF4] px-2.5 py-1 text-[11px] font-medium text-[#5B2BC4] sm:inline"
          title={`${casePrimaryLabel(activeMatter)} · ${activeMatter.representedParty}`}
        >
          {casePrimaryLabel(activeMatter)} · {activeMatter.representedParty}
        </span>
        <button type="submit" className="rounded-full bg-[#6D3BE6] px-3 py-1.5 text-xs font-medium text-white">
          Enviar
        </button>
      </form>
      <div className="sr-only">{alexiaSuggestions(pathname).join(", ")}</div>
    </div>
  );
}

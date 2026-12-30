"use client";

import { FormEvent, useState } from "react";
import { usePathname } from "next/navigation";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { alexiaSuggestions, shouldHideAskBar } from "@/lib/alexia/suggestions";
import { useWorkspace } from "@/lib/store/workspace";

export function AlexiaAskBar() {
  const pathname = usePathname();
  const {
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
        data-tour="alexia-bar"
        onSubmit={onSubmit}
        className="alexia-ask-pill pointer-events-auto flex w-full max-w-[720px] items-center gap-2 rounded-full border border-[#1B2F5B]/25 bg-white/95 dark:border-white/15 dark:bg-[#111D36]/95 px-2 py-1.5 shadow-lg backdrop-blur-md transition-[border-color,box-shadow] focus-within:border-[#1B2F5B] focus-within:ring-2 focus-within:ring-[#1B2F5B]/20"
      >
        <button
          type="button"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          onClick={() => openWith()}
          aria-label="Abrir Alexia"
        >
          <AlexiaAvatar size="sm" mood="idle" label="" />
        </button>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Pregunta lo que quieras a Alexia…"
          aria-label="Pregunta para Alexia"
          className="alexia-ask-input min-w-0 flex-1 border-0 bg-transparent text-sm text-ink shadow-none outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
        />
        <button type="submit" className="rounded-full bg-[#1B2F5B] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A4478] dark:bg-[#34508A] dark:hover:bg-[#4262A0]">
          Enviar
        </button>
      </form>
      <div className="sr-only">{alexiaSuggestions(pathname).join(", ")}</div>
    </div>
  );
}

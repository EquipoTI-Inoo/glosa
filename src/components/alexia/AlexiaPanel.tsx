"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Maximize2, Mic, Plus, Send, X } from "lucide-react";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { ChatView } from "@/components/chat/ChatView";
import { CaseContextSelect } from "@/components/cases/CaseContextSelect";
import { alexiaSuggestions } from "@/lib/alexia/suggestions";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useWorkspace } from "@/lib/store/workspace";

const ACTIONS = [
  { label: "Resumir caso", prompt: "Resume el expediente del caso activo." },
  { label: "Redactar", prompt: "Redacta un borrador breve para el caso activo." },
  { label: "Buscar jurisprudencia", prompt: "Busca jurisprudencia relevante para el caso activo." },
  { label: "Plazos", prompt: "Lista los plazos del caso activo." },
];

export function AlexiaPanel() {
  const pathname = usePathname();
  const { session } = useAuth();
  const {
    alexiaOpen,
    setAlexiaOpen,
    activeConversation,
    setPendingPrompt,
    pendingPrompt,
  } = useWorkspace();
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const firstName = session?.name?.trim().split(/\s+/)[0] || "";
  const suggestions = useMemo(() => alexiaSuggestions(pathname).slice(0, 3), [pathname]);
  const empty = activeConversation.messages.length === 0 && !pendingPrompt;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setAlexiaOpen(!alexiaOpen);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [alexiaOpen, setAlexiaOpen]);

  if (!alexiaOpen || pathname.startsWith("/chat")) return null;

  function ask(text: string) {
    const value = text.trim();
    if (!value) return;
    setPendingPrompt(value);
    setDraft("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    ask(draft);
  }

  function dictate() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return;
    const recognition = new Speech();
    recognition.lang = "es-PE";
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript;
      if (text) setDraft((current) => `${current} ${text}`.trim());
    };
    recognition.start();
  }

  return (
    <aside
      data-tour="alexia-panel"
      className="fixed inset-0 z-[60] flex bg-[#F4F6FA] p-0 lg:static lg:z-auto lg:w-[400px] lg:shrink-0 lg:bg-transparent lg:p-2 lg:pl-0"
      aria-label="Panel de Alexia"
    >
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-white lg:rounded-[16px] lg:border lg:border-[#E3E8EF]">
        <div className="flex h-11 shrink-0 items-center gap-2 px-3">
          <AlexiaSpark size={16} />
          <div className="relative mr-auto">
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-ink"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              Alexia
              <ChevronDown size={16} strokeWidth={1.5} />
            </button>
            {menuOpen && (
              <div className="absolute left-0 top-full z-10 mt-1 min-w-[180px] rounded-[8px] border border-border bg-card p-1 shadow-lg">
                <Link href="/chat" className="flex h-9 items-center rounded-[6px] px-3 text-sm hover:bg-surface-2" onClick={() => setAlexiaOpen(false)}>
                  Abrir chat completo
                </Link>
              </div>
            )}
          </div>
          <Link
            href="/chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2"
            aria-label="Expandir Alexia"
            title="Expandir"
            onClick={() => setAlexiaOpen(false)}
          >
            <Maximize2 size={16} strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-2 hover:bg-surface-2"
            aria-label="Cerrar panel"
            title="Cerrar"
            onClick={() => setAlexiaOpen(false)}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {empty ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
            <div className="pt-4">
              <AlexiaSpark size={48} />
              <h2 className="mt-4 font-display text-[28px] font-normal leading-9 tracking-[-0.02em] text-ink">
                ¿Qué tienes en mente{firstName ? `, ${firstName}` : ""}?
              </h2>
            </div>
            <p className="mt-5 text-[13px] font-medium text-ink-2">Sugerido</p>
            <ul className="mt-1">
              {suggestions.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-[8px] px-1 py-2 text-left text-[14px] text-ink hover:bg-surface-2"
                    onClick={() => ask(suggestion)}
                  >
                    <ArrowUpRight size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" />
                    <span>{suggestion}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {ACTIONS.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="rounded-[8px] border border-[#E3E8EF] bg-white px-3 py-3 text-left text-[13px] font-medium text-ink hover:bg-surface-2"
                  onClick={() => ask(action.prompt)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-hidden">
            <ChatView variant="drawer" />
          </div>
        )}

        {empty && (
          <form onSubmit={onSubmit} className="shrink-0 border-t border-[#E3E8EF] px-3 py-3">
            <div className="mb-2">
              <CaseContextSelect allowNone className="w-full" />
            </div>
            <div className="flex items-end gap-1 rounded-[12px] border border-[#E3E8EF] bg-[#F4F6FA] px-2 py-1.5">
              <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-2 hover:bg-white" aria-label="Adjuntar" title="Adjuntar">
                <Plus size={16} strokeWidth={1.5} />
              </button>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={2}
                placeholder="Pregunta lo que quieras a Alexia…"
                aria-label="Pregunta para Alexia"
                className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent text-[14px] outline-none"
              />
              <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-2 hover:bg-white" aria-label="Dictar" title="Dictar" onClick={dictate}>
                <Mic size={16} strokeWidth={1.5} />
              </button>
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Enviar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1B2F5B] text-white hover:bg-[#2A4478] disabled:opacity-40"
              >
                <Send size={16} strokeWidth={1.5} />
              </button>
            </div>
            <p className="mt-2 text-center text-[12px] text-ink-3">Alexia usa IA y puede cometer errores.</p>
          </form>
        )}
      </div>
    </aside>
  );
}

type SpeechRecognition = {
  lang: string;
  start: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
};

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

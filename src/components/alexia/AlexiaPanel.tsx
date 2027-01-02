"use client";

import { type CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  ChevronDown,
  ClipboardList,
  CornerDownRight,
  FilePenLine,
  History,
  Lightbulb,
  Scale,
  SquarePen,
  X,
} from "lucide-react";
import { AlexiaLayoutMenu } from "@/components/alexia/AlexiaLayoutMenu";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { ChatView } from "@/components/chat/ChatView";
import { alexiaSuggestions, shouldHideAskBar } from "@/lib/alexia/suggestions";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

const ACTIONS = [
  { label: "Resumir caso", prompt: "Resume el expediente del caso activo.", icon: ClipboardList },
  { label: "Redactar", prompt: "Redacta un borrador breve para el caso activo.", icon: FilePenLine },
  { label: "Jurisprudencia", prompt: "Busca jurisprudencia relevante para el caso activo.", icon: Scale },
  { label: "Plazos", prompt: "Lista los plazos del caso activo.", icon: CalendarClock },
];

const RECENT_LIMIT = 8;

/** Chat de Alexia junto al trabajo: acoplado a un lado, flotante o, en móvil, como hoja completa. */
export function AlexiaPanel() {
  const pathname = usePathname();
  const { alexiaOpen, setAlexiaOpen, alexiaLayout, collapsed } = useWorkspace();
  const [historyFirst, setHistoryFirst] = useState(false);
  const inChat = pathname.startsWith("/chat");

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

  if (inChat) return null;
  if (!alexiaOpen) {
    if (alexiaLayout !== "flotante" || shouldHideAskBar(pathname)) return null;
    return (
      <AskPill
        onOpen={(history) => {
          setHistoryFirst(history);
          setAlexiaOpen(true);
        }}
      />
    );
  }

  // El mismo elemento sirve para los tres diseños: cambiar de lado no interrumpe una respuesta en curso.
  return (
    <aside
      data-tour="alexia-panel"
      data-layout={alexiaLayout}
      style={{ "--alexia-left": collapsed ? "60px" : "236px" } as CSSProperties}
      aria-label="Panel de Alexia"
      className={cn(
        "no-print fixed inset-0 z-[60] flex bg-background",
        alexiaLayout === "flotante"
          ? "lg:inset-auto lg:bottom-5 lg:right-5 lg:z-40 lg:h-[min(720px,calc(100dvh-84px))] lg:w-[400px] lg:bg-transparent"
          : // Entre 1024 y 1279 px no cabe al lado del contenido: se superpone a ese costado.
            "lg:inset-y-0 lg:top-12 lg:z-40 lg:w-[416px] lg:bg-transparent lg:p-4 xl:static xl:z-auto xl:shrink-0",
        alexiaLayout === "izquierda" && "lg:left-[var(--alexia-left)] lg:right-auto xl:pr-0",
        alexiaLayout === "derecha" && "lg:left-auto lg:right-0 xl:order-last xl:pl-0",
      )}
    >
      <PanelCard historyFirst={historyFirst} onClose={() => { setHistoryFirst(false); setAlexiaOpen(false); }} />
    </aside>
  );
}

function PanelCard({ historyFirst, onClose }: { historyFirst: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { session } = useAuth();
  const { alexiaLayout, setPendingPrompt } = useWorkspace();
  const firstName = session?.name?.trim().split(/\s+/)[0] || "";
  const suggestions = useMemo(() => alexiaSuggestions(pathname).slice(0, 3), [pathname]);

  return (
    <div
      className={cn(
        "flex h-full min-w-0 flex-1 flex-col bg-card lg:rounded-[20px] lg:border lg:border-border",
        alexiaLayout === "flotante" ? "lg:shadow-[0_24px_56px_-16px_rgba(15,30,61,0.35)]" : "lg:shadow-[0_24px_56px_-16px_rgba(15,30,61,0.35)] xl:shadow-[var(--elev-sm)]",
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-1 px-4">
        <ConversationMenu startOpen={historyFirst} />
        <AlexiaLayoutMenu className="hidden lg:block" />
        <button type="button" className="alexia-icon-btn" aria-label="Cerrar panel" title="Cerrar" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <ChatView
          variant="drawer"
          emptyState={
            <div className="flex min-h-full flex-col">
              <div className="pb-6 pt-2">
                <AlexiaSpark size={40} motion="enter" />
                <h2 className="app-serif mt-3 text-[28px] leading-[34px] text-ink">
                  ¿En qué te ayudo{firstName ? `, ${firstName}` : ""}?
                </h2>
              </div>
              <section className="mt-auto rounded-[16px] border border-border px-3 py-3" aria-labelledby="alexia-sugerido">
                <h3 id="alexia-sugerido" className="flex items-center gap-2 px-1.5 text-[14px] text-ink">
                  <Lightbulb size={16} aria-hidden="true" /> Sugerido
                </h3>
                <ul className="mt-1.5">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        className="flex min-h-9 w-full items-center gap-2 rounded-[8px] px-1.5 py-1.5 text-left text-[14px] leading-5 text-ink hover:bg-surface-2"
                        onClick={() => setPendingPrompt(suggestion)}
                      >
                        <CornerDownRight size={16} className="alexia-accent shrink-0" aria-hidden="true" />
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ACTIONS.map(({ label, prompt, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    className="flex flex-col items-start gap-2 rounded-[16px] border border-border px-3 py-2.5 text-left text-[13px] leading-5 text-ink transition hover:border-border-strong hover:bg-surface-2"
                    onClick={() => setPendingPrompt(prompt)}
                  >
                    <Icon size={18} className="alexia-accent" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          }
        />
      </div>
    </div>
  );
}

/** «Alexia ⌄»: nueva conversación y conversaciones recientes. */
function ConversationMenu({ startOpen }: { startOpen: boolean }) {
  const { conversations, activeConversation, setActiveConversationId, createConversation } = useWorkspace();
  const [open, setOpen] = useState(startOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const recent = conversations.filter((item) => item.messages.length > 0).slice(0, RECENT_LIMIT);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const item = "flex min-h-9 w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[14px] leading-5 hover:bg-surface-2";
  return (
    <div
      ref={rootRef}
      className="relative mr-auto"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="alexia-spark-host -ml-1 inline-flex h-9 items-center gap-2 rounded-full bg-surface-2 px-3 text-[14px] text-ink hover:bg-[var(--row-hover)]"
        aria-expanded={open}
        aria-label="Alexia: conversaciones"
        onClick={() => setOpen((value) => !value)}
      >
        <AlexiaSpark size={18} />
        Alexia
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 max-h-[320px] w-[280px] overflow-y-auto rounded-[12px] border border-border bg-card p-1.5 text-ink shadow-[var(--elev-pop)]">
          <button
            type="button"
            className={item}
            onClick={() => {
              if (activeConversation.messages.length > 0) createConversation();
              setOpen(false);
            }}
          >
            <SquarePen size={16} className="shrink-0 text-ink-2" aria-hidden="true" /> Nueva conversación
          </button>
          <p className="px-2.5 pb-1 pt-2 text-[12px] leading-4 text-ink-3">Recientes</p>
          {recent.length === 0 && <p className="px-2.5 pb-2 text-[13px] text-ink-2">Aún no hay conversaciones.</p>}
          {recent.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              aria-current={conversation.id === activeConversation.id ? "true" : undefined}
              className={cn(item, conversation.id === activeConversation.id && "bg-surface-2")}
              onClick={() => {
                setActiveConversationId(conversation.id);
                setOpen(false);
              }}
            >
              <span className="truncate">{conversation.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Diseño flotante con el chat cerrado: una barra breve al pie, siempre a mano. */
function AskPill({ onOpen }: { onOpen: (history: boolean) => void }) {
  const { setPendingPrompt, alexiaBusy } = useWorkspace();
  const [draft, setDraft] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) setPendingPrompt(draft.trim());
    setDraft("");
    onOpen(false);
  }

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <form onSubmit={onSubmit} className="alexia-pill alexia-spark-host pointer-events-auto flex h-12 w-full max-w-[380px] items-center gap-1 pl-4 pr-1.5">
        <AlexiaSpark size={20} motion={alexiaBusy ? "thinking" : "idle"} />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Pregunta lo que quieras"
          aria-label="Pregunta para Alexia"
          className="alexia-ask-input ml-2 min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none"
        />
        <button type="button" className="alexia-icon-btn" aria-label="Conversaciones recientes" title="Conversaciones recientes" onClick={() => onOpen(true)}>
          <History size={16} />
        </button>
        <AlexiaLayoutMenu trigger="dots" side="top" className="hidden lg:block" />
      </form>
    </div>
  );
}

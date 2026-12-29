"use client";

import Link from "next/link";
import { Maximize2, Minus, SquarePen, X } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { ChatView } from "@/components/chat/ChatView";
import { alexiaSuggestions } from "@/lib/alexia/suggestions";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { usePathname } from "next/navigation";

const iconBtn =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-transparent text-ink-2 transition hover:bg-surface-2 hover:text-ink";

export function AlexiaDrawer() {
  const pathname = usePathname();
  const {
    alexiaOpen,
    setAlexiaOpen,
    conversations,
    activeConversation,
    setActiveConversationId,
    createConversation,
    cases,
    clients,
    setPendingPrompt,
    setAskBarHidden,
  } = useWorkspace();

  if (!alexiaOpen || pathname.startsWith("/chat")) return null;

  // El encabezado solo nombra el caso o el cliente cuando se está dentro de su ficha.
  const routeCaseId = pathname.match(/^\/casos\/([^/?#]+)/)?.[1];
  const routeClientId = pathname.match(/^\/clientes\/([^/?#]+)/)?.[1];
  const routeMatter = routeCaseId ? cases.find((matter) => matter.id === decodeURIComponent(routeCaseId)) : undefined;
  const routeClient = routeClientId ? clients.find((client) => client.id === decodeURIComponent(routeClientId)) : undefined;
  const contextLabel = routeMatter
    ? `${casePrimaryLabel(routeMatter)} · ${routeMatter.representedParty}`
    : routeClient?.name;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Cerrar panel de Alexia"
        className="flex-1 bg-black/40"
        onClick={() => setAlexiaOpen(false)}
      />
      <aside className="flex h-full w-full max-w-[440px] min-w-0 flex-col overflow-x-hidden border-l border-border bg-background shadow-xl">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <AlexiaAvatar size="sm" mood="idle" label="" />
          <p className="mr-auto min-w-0 truncate text-sm font-medium" title={contextLabel ? `Alexia · ${contextLabel}` : "Alexia"}>
            Alexia
            {contextLabel ? <span className="text-ink-3"> · {contextLabel}</span> : null}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className={iconBtn}
              aria-label="Nueva conversación"
              title="Nueva conversación"
              onClick={() => createConversation()}
            >
              <SquarePen size={15} aria-hidden="true" />
            </button>
            <Link
              href="/chat"
              className={iconBtn}
              aria-label="Abrir chat completo"
              title="Abrir chat completo"
              onClick={() => setAlexiaOpen(false)}
            >
              <Maximize2 size={15} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className={iconBtn}
              aria-label="Minimizar Alexia"
              title="Minimizar Alexia"
              onClick={() => {
                setAskBarHidden(true);
                setAlexiaOpen(false);
              }}
            >
              <Minus size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={iconBtn}
              aria-label="Cerrar panel"
              title="Cerrar panel"
              onClick={() => setAlexiaOpen(false)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto border-b border-border px-3 py-2">
          {conversations.slice(0, 6).map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              className={
                conversation.id === activeConversation.id
                  ? "shrink-0 rounded-full bg-[#F1ECF4] px-2.5 py-1 text-[12px] font-medium text-[#5B2BC4]"
                  : "shrink-0 rounded-full border border-border px-2.5 py-1 text-[12px] text-ink-2"
              }
              onClick={() => setActiveConversationId(conversation.id)}
            >
              {conversation.title}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 px-3 py-2">
          {alexiaSuggestions(pathname).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="rounded-full border border-border px-2.5 py-1 text-[12px] hover:bg-surface-2"
              onClick={() => setPendingPrompt(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1">
          <ChatView variant="drawer" />
        </div>
      </aside>
    </div>
  );
}

"use client";

import Link from "next/link";
import { ChatView } from "@/components/chat/ChatView";
import { alexiaSuggestions } from "@/lib/alexia/suggestions";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { usePathname } from "next/navigation";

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
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          <p className="mr-auto min-w-0 truncate text-sm font-medium" title={contextLabel ? `Alexia · ${contextLabel}` : "Alexia"}>
            Alexia
            {contextLabel ? <span className="text-ink-3"> · {contextLabel}</span> : null}
          </p>
          <button
            type="button"
            className="rounded-md border border-border px-2 py-1 text-xs"
            onClick={() => createConversation()}
          >
            Conversación nueva
          </button>
          <Link href="/chat" className="rounded-md border border-border px-2 py-1 text-xs" onClick={() => setAlexiaOpen(false)}>
            Ver completo
          </Link>
          <button
            type="button"
            className="rounded-md border border-border px-2 py-1 text-xs"
            onClick={() => {
              setAskBarHidden(true);
              setAlexiaOpen(false);
            }}
          >
            Ocultar barra
          </button>
          <button type="button" className="rounded-md border border-border px-2 py-1 text-xs" onClick={() => setAlexiaOpen(false)}>
            Cerrar
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto border-b border-border px-3 py-2">
          {conversations.slice(0, 6).map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              className={
                conversation.id === activeConversation.id
                  ? "shrink-0 rounded-full bg-[#F1ECF4] px-2.5 py-1 text-[11px] font-medium text-[#5B2BC4]"
                  : "shrink-0 rounded-full border border-border px-2.5 py-1 text-[11px] text-ink-2"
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
              className="rounded-full border border-border px-2.5 py-1 text-[11px] hover:bg-surface-2"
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

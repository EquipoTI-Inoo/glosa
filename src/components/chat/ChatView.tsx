"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUp, Copy, Mic, Plus, SquarePen } from "lucide-react";
import { AlexiaLayoutMenu } from "@/components/alexia/AlexiaLayoutMenu";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { CaseContextSelect } from "@/components/cases/CaseContextSelect";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { SourceSelector } from "@/components/sources/SourceSelector";
import { selectedSourceNames, useSourceSelection } from "@/lib/sources/selection";
import { clearEditorDraft, WordEditor } from "@/components/editor/WordEditor";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { newId, useWorkspace } from "@/lib/store/workspace";
import { Markdown } from "@/components/chat/Markdown";
import { createSendGuard } from "@/lib/chat/send-guard";
import type { AgentStep, AttachmentMeta, ChatMessage, Citation } from "@/lib/types";

const QUICK_ACTIONS = [
  "Revisar contrato",
  "Redactar cláusula",
  "Buscar jurisprudencia",
  "Resumir expediente",
];

function StepTrace({ steps }: { steps: AgentStep[] }) {
  return (
    <ol className="mt-3 space-y-1.5 rounded-[12px] border border-line bg-bg px-3 py-2 text-xs">
      {steps.map((step) => (
        <li key={step.id} className="flex gap-2">
          <span
            className={cn(
              "mt-1 h-1.5 w-1.5 shrink-0 rounded-[12px]",
              step.status === "hecho" ? "bg-bajo" : step.status === "en curso" ? "bg-tinta" : "bg-line",
            )}
          />
          <span>
            <span className="font-medium">{step.title}.</span>{" "}
            <span className="text-ink-2">{step.detail}</span>
          </span>
        </li>
      ))}
    </ol>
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

const noSubscription = () => () => undefined;

export function ChatView({
  variant = "page",
  emptyState,
}: {
  variant?: "page" | "drawer";
  /** Contenido inicial propio del panel; la página usa su bienvenida. */
  emptyState?: ReactNode;
}) {
  const {
    activeConversation,
    contextMatter,
    appendMessage,
    replaceMessage,
    updateConversation,
    setSource,
    pendingPrompt,
    setPendingPrompt,
    setAlexiaBusy,
  } = useWorkspace();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // Viaja el caso que se ve en el selector del chat (MatterRouteSync lo ajusta al abrir un caso
  // o un cliente). En la ficha de un cliente también se adjunta ese cliente.
  const routeClientId = pathname.match(/^\/clientes\/([^/?#]+)/)?.[1];
  const safeDecodeParam = (raw: string | undefined) => {
    if (!raw) return undefined;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  };
  const contextMatterId = contextMatter?.id ?? undefined;
  const contextClientId = safeDecodeParam(routeClientId) ?? contextMatter?.clientId ?? undefined;
  const initialQ = searchParams.get("q") ?? "";
  const [draft, setDraft] = useState(initialQ);
  const [selectedCiteId, setSelectedCiteId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState<{ id: string; text: string } | null>(null);
  const [editedDraftText, setEditedDraftText] = useState("");
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const sourceSelection = useSourceSelection();
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canDictate = useSyncExternalStore(
    noSubscription,
    () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    () => false,
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const sendGuard = useRef(createSendGuard());

  const mountedRef = useRef(false);
  useEffect(() => {
    if (!pendingPrompt?.trim() || busy) return;
    const prompt = pendingPrompt;
    setPendingPrompt(null);
    void send(prompt);
    // Solo dispara cuando llega un encargo desde la barra o una sugerencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeConversation.messages.length, busy]);

  const composerValue = draft || pendingPrompt || "";

  const empty = activeConversation.messages.length === 0;

  async function extractFiles(files: FileList | File[]) {
    const next: AttachmentMeta[] = [];
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/extract", { method: "POST", body: form, credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo leer el archivo");
      next.push({
        id: newId("att"),
        name: data.name,
        mime: data.mime,
        size: data.size,
        text: data.text,
      });
    }
    setAttachments((current) => [...current, ...next]);
  }

  async function send(text: string, approved = false, planMessageId?: string, approvedUserMessageId?: string) {
    const message = text.trim();
    if (!message || busy) return;
    // Guardia sincrona: Enter + clic, doble montaje de pendingPrompt o doble clic no duplican el POST.
    const guardKey = approved ? "aprobar:" + (planMessageId ?? message) : message;
    if (!sendGuard.current.tryAcquire(guardKey)) return;
    setBusy(true);
    setAlexiaBusy(true);
    setError(null);
    const conversationId = activeConversation.id;
    // Id local provisional del mensaje del usuario; se reemplaza por el id persistido que devuelve el servidor.
    let localUserMessageId = approvedUserMessageId;

    if (!approved) {
      localUserMessageId = newId("msg");
      appendMessage(conversationId, {
        id: localUserMessageId,
        role: "user",
        content: message,
        createdAt: new Date().toISOString(),
        attachments,
      });
      setDraft("");
      setPendingPrompt(null);
    }

    let planDataIfExecuted: Record<string, unknown> | null = null;
    try {
      if (!approved) {
        const planResponse = await fetch("/api/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            attachments,
            matterId: contextMatterId,
            clientId: contextClientId,
            screen: pathname,
            conversationId: conversationId,
            sourceNames: selectedSourceNames(sourceSelection),
            mode: "auto",
          }),
        });
        const planData = await planResponse.json();
        if (!planResponse.ok) throw new Error(planData.error || "No se pudo completar la consulta");
        if (planData.needsApproval) {
          const planMessage: ChatMessage = {
            id: newId("msg"),
            role: "assistant",
            content: "Propongo este plan antes de ejecutar la tarea. El abogado puede aprobarlo o rechazarlo.",
            createdAt: new Date().toISOString(),
            pendingApproval: true,
            plan: planData.plan,
            steps: planData.plan,
          };
          appendMessage(conversationId, planMessage);
          updateConversation(conversationId, (conversation) => ({
            ...conversation,
            status: "requiere aprobación",
            title: conversation.messages.length <= 1 ? message.slice(0, 48) : conversation.title,
          }));
          setBusy(false);
          sendGuard.current.release();
          return;
        }
        planDataIfExecuted = planData;
      }

      let result: Record<string, unknown> = planDataIfExecuted ?? {};
      if (approved || !planDataIfExecuted) {
        const response = await fetch("/api/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            attachments,
            matterId: contextMatterId,
            clientId: contextClientId,
            screen: pathname,
            conversationId,
            sourceNames: selectedSourceNames(sourceSelection),
            approved: true,
            mode: "execute",
          }),
        });
        result = await response.json();
        if (!response.ok) throw new Error((result.error as string) || "No se pudo completar la consulta");
      }

      const assistant: ChatMessage = {
        id: typeof result.assistantMessageId === "string" ? result.assistantMessageId : newId("msg"),
        role: "assistant",
        content: String(result.content ?? ""),
        createdAt: new Date().toISOString(),
        citations: result.citations as ChatMessage["citations"],
        retrieval: result.retrieval as ChatMessage["retrieval"],
        steps: result.steps as ChatMessage["steps"],
      };

      if (planMessageId) {
        replaceMessage(conversationId, planMessageId, assistant);
      } else {
        appendMessage(conversationId, assistant);
      }
      const serverUserId = typeof result.userMessageId === "string" ? result.userMessageId : null;
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        status: "lista",
        title:
          conversation.title === "Nueva conversación" || !conversation.title ? message.slice(0, 48) : conversation.title,
        messages:
          serverUserId && localUserMessageId
            ? conversation.messages.map((item) => (item.id === localUserMessageId ? { ...item, id: serverUserId } : item))
            : conversation.messages,
      }));
      setAttachments([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      sendGuard.current.release();
      setBusy(false);
      setAlexiaBusy(false);
    }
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

  async function saveEditedDraft() {
    if (!editingDraft) return;
    const conversationId = activeConversation.id;
    const current = activeConversation.messages.find((item) => item.id === editingDraft.id);
    if (!current) return;
    setSavingDraft(true);
    setDraftError(null);
    replaceMessage(conversationId, editingDraft.id, { ...current, content: editedDraftText });
    try {
      const response = await fetch("/api/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ conversationId, messageId: editingDraft.id, content: editedDraftText }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setDraftError(
          `La edición quedó en este navegador, pero no se guardó en el servidor: ${data.error || `error ${response.status}`}`,
        );
        return;
      }
      setEditingDraft(null);
    } catch {
      setDraftError("La edición quedó en este navegador, pero no hay conexión con el servidor.");
    } finally {
      setSavingDraft(false);
    }
  }

  // Los marcadores [n] se numeran por respuesta: el panel agrupa igual para que cada número coincida con el texto.
  const citationGroups = useMemo(
    () =>
      activeConversation.messages
        .filter((message) => message.role === "assistant")
        .map((message, index) => ({
          messageId: message.id,
          label: `Respuesta ${index + 1}`,
          citations: (message.citations ?? []) as Citation[],
        }))
        .filter((group) => group.citations.length > 0),
    [activeConversation.messages],
  );
  const citationCount = new Set(citationGroups.flatMap((group) => group.citations.map((citation) => citation.id))).size;

  /** Encargo que originó un plan: el mensaje del usuario inmediatamente anterior, no el último del hilo. */
  function requestForPlan(planMessageId: string) {
    const planIndex = activeConversation.messages.findIndex((message) => message.id === planMessageId);
    return activeConversation.messages.slice(0, Math.max(0, planIndex)).findLast((message) => message.role === "user");
  }

  return (
    <div className={variant === "drawer" ? "flex h-full min-w-0 flex-col" : "grid h-full min-w-0 lg:grid-cols-[1fr_320px]"}>
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", variant === "page" && "lg:border-r lg:border-border")}>
        {/* Alexia v7 header */}
        <div className={variant === "drawer" ? "hidden" : "flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3.5 lg:px-8"}>
          <div className="flex items-center gap-3">
            <AlexiaSpark size={32} motion={busy ? "thinking" : "enter"} />
            <div>
              <h1 className="text-[15px] font-medium text-ink">Alexia</h1>
              <p className="text-[12px] text-ink-3">
                Asistente jurídica · Pulsa una cita [n] para ver su fuente
              </p>
            </div>
          </div>
          {variant === "page" ? (
            <div className="flex items-center gap-2">
              <CaseContextSelect allowNone />
              <AlexiaLayoutMenu className="hidden lg:block" />
            </div>
          ) : null}
        </div>

        <div className={cn("min-h-0 flex-1 overflow-y-auto", variant === "drawer" ? "px-4 py-2" : "px-4 py-5 lg:px-8")}>
        {empty && emptyState && !busy ? (
          emptyState
        ) : empty ? (
          <div className="mx-auto max-w-2xl pt-8">
            <h2 className="app-serif text-[36px] leading-[42px]">
              ¿Qué necesita el expediente hoy?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-2">
              Alexia cita sus fuentes; tú apruebas y decides qué sale del estudio.
            </p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  className="rounded-[12px] border border-line bg-surface px-4 py-3 text-left text-sm hover:bg-surface-2"
                  onClick={() => send(action)}
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {activeConversation.messages.map((message) => (
              <article
                key={message.id}
                className={cn(
                  "rounded-[12px] border px-4 py-3",
                  message.role === "user"
                    ? "ml-8 border-line bg-surface-2"
                    : "mr-4 border-line bg-surface",
                )}
              >
                <div className="flex items-center gap-2">
                  {message.role === "assistant" && <AlexiaSpark size={16} />}
                  <p className="text-[12px] font-medium text-ink-3">
                    {message.role === "user"
                      ? "Tu consulta"
                      : `${brand.agentName} · ${message.citations?.length ?? 0} ${(message.citations?.length ?? 0) === 1 ? "fuente" : "fuentes"}`}
                  </p>
                </div>
                <div className="mt-2 text-sm leading-6">
                  {message.role === "assistant" ? (
                    <Markdown content={message.content} citations={message.citations} onCite={setSource} />
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
                {message.role === "assistant" && !message.pendingApproval && (message.citations?.length ?? 0) === 0 && (
                  <p className="mt-2 text-xs text-ink-2">
                    {message.retrieval && message.retrieval.terms.length
                      ? "Sin fuentes indexadas para esta consulta (" + message.retrieval.terms.join(", ") + "). Puedes ampliar la búsqueda en Jurisprudencia o revisar Fuentes."
                      : "Esta respuesta no cita fuentes del corpus. Contrástala antes de usarla."}
                  </p>
                )}
                {message.attachments?.length ? (
                  <p className="mt-2 text-xs text-ink-2">
                    Adjuntos: {message.attachments.map((item) => item.name).join(", ")}
                  </p>
                ) : null}
                {message.steps && <StepTrace steps={message.steps} />}
                {message.role === "assistant" && !message.pendingApproval && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 " aria-label="Editar borrador" title="Editar borrador"
                      onClick={() => {
                        // El editor parte siempre del contenido actual del mensaje, no de una copia local antigua.
                        clearEditorDraft(`chat-${message.id}`);
                        setEditingDraft({ id: message.id, text: message.content });
                        setEditedDraftText(message.content);
                      }}
                    >
<SquarePen className="h-4 w-4" aria-hidden="true" />
</button>
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 sm:h-8 sm:w-8 " aria-label="Copiar respuesta" title="Copiar respuesta"
                      onClick={() => void navigator.clipboard.writeText(message.content)}
                    >
<Copy className="h-4 w-4" aria-hidden="true" />
</button>
                    <SaveToCase kind="escrito" title="Borrador del chat" body={message.content} href="/chat" />
                  </div>
                )}
                {message.pendingApproval && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-fg"
                      onClick={() => {
                        const origin = requestForPlan(message.id);
                        void send(origin?.content || composerValue, true, message.id, origin?.id);
                      }}
                    >
                      Aprobar plan
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-line px-3 py-1.5 text-sm"
                      onClick={() => {
                        replaceMessage(activeConversation.id, message.id, {
                          ...message,
                          pendingApproval: false,
                          content: "Plan rechazado. Puede reformular el encargo.",
                          steps: message.plan?.map((step) => ({ ...step, status: "omitido" })),
                        });
                        updateConversation(activeConversation.id, (conversation) => ({
                          ...conversation,
                          status: "lista",
                        }));
                      }}
                    >
                      Rechazar
                    </button>
                  </div>
                )}
              </article>
            ))}
            {busy && (
              <p role="status" className="flex items-center gap-2.5 text-sm text-ink-2">
                <AlexiaSpark size={24} motion="thinking" />
                Alexia está analizando el expediente…
              </p>
            )}
            {error && <p className="text-sm text-alto">{error}</p>}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        className={variant === "drawer" ? "px-4 pb-3 pt-2" : "border-t border-line bg-surface px-4 py-3 lg:px-8"}
        onSubmit={(event) => {
          event.preventDefault();
          void send(composerValue);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files.length) {
            void extractFiles(event.dataTransfer.files).catch((err: Error) => setError(err.message));
          }
        }}
      >
        <div className="mx-auto max-w-3xl">
          {variant === "page" && (
            <>
              <div className="mb-2">
                <SourceSelector compact />
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action}
                    type="button"
                    className="rounded-full border border-line px-3 py-1 text-xs hover:bg-surface-2"
                    onClick={() => setDraft(action)}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </>
          )}
          {attachments.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-2 text-xs">
              {attachments.map((file) => (
                <li key={file.id} className="rounded-md bg-surface-2 px-2 py-1">
                  {file.name}
                </li>
              ))}
            </ul>
          )}
          {variant === "drawer" && <CaseContextSelect allowNone className="alexia-case-tab" />}
          <div className="alexia-composer">
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept=".txt,.md,.pdf,.docx,text/plain,application/pdf"
              multiple
              onChange={(event) => {
                if (event.target.files?.length) {
                  void extractFiles(event.target.files).catch((err: Error) => setError(err.message));
                }
              }}
            />
            <textarea
              value={composerValue}
              onChange={(event) => {
                setPendingPrompt(null);
                setDraft(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(composerValue);
                }
              }}
              rows={variant === "drawer" ? 1 : 2}
              placeholder="Escribe un encargo o adjunta un contrato…"
              aria-label="Encargo para Alexia"
              className="alexia-ask-input block max-h-40 min-h-[44px] w-full resize-none bg-transparent px-1 text-[14px] leading-6 outline-none"
            />
            <div className="mt-1 flex items-center gap-1">
              <button
                type="button"
                className="alexia-icon-btn border border-border"
                onClick={() => fileRef.current?.click()}
                aria-label="Adjuntar archivo"
                title="Adjuntar archivo"
              >
                <Plus size={16} />
              </button>
              <span className="flex-1" />
              {canDictate && (
                <button type="button" className="alexia-icon-btn" aria-label="Dictar" title="Dictar" onClick={dictate}>
                  <Mic size={16} />
                </button>
              )}
              <button
                type="submit"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-fg transition hover:bg-[var(--primary-hover)] disabled:opacity-40"
                disabled={busy || !composerValue.trim()}
                aria-label="Enviar"
              >
                <ArrowUp size={18} />
              </button>
            </div>
          </div>
          {variant === "drawer" && (
            <p className="mt-2 text-center text-[12px] leading-4 text-ink-3">Alexia usa IA y puede cometer errores.</p>
          )}
        </div>
      </form>
      </div>

      {/* Right panel: Fuentes citadas (v7) */}
      <aside className={variant === "drawer" ? "hidden" : "hidden min-h-0 flex-col overflow-y-auto bg-background p-5 lg:flex"}>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-[14px] font-medium text-ink">Fuentes citadas</h2>
          <span className="text-[12px] text-ink-3">{citationCount} enlazadas</span>
        </div>

        <div className="mt-4 space-y-3">
          {citationGroups.length === 0 ? (
            <p className="rounded-[12px] border border-border bg-card p-3.5 text-[12.5px] leading-5 text-ink-3">
              Las citas numeradas [1] [2] [3] de Alexia aparecerán aquí con su pasaje literal para verificarlas antes de decidir.
            </p>
          ) : (
            citationGroups.map((group) => (
              <section key={group.messageId} className="space-y-3">
                {citationGroups.length > 1 && <h3 className="text-[12px] font-medium text-ink-2">{group.label}</h3>}
                {group.citations.map((citation, idx) => {
                  const citeKey = `${group.messageId}:${citation.id}`;
                  const active = selectedCiteId === citeKey;
                  return (
                    <button
                      key={citeKey}
                      type="button"
                      onClick={() => {
                        setSelectedCiteId(citeKey);
                        setSource(citation);
                      }}
                      className={cn(
                        "block w-full rounded-[12px] border bg-card p-3.5 text-left transition",
                        active ? "border-[#1B2F5B] ring-1 ring-[#1B2F5B]/20" : "border-border hover:border-border-strong",
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[12px] bg-[#34508A] font-mono text-[12px] text-white">
                          {idx + 1}
                        </span>
                        <span className="text-[13px] font-medium leading-snug text-ink">{citation.title}</span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-ink-3">{citation.locator}</p>
                      <p className="mt-1.5 line-clamp-3 text-[12px] leading-[1.5] text-ink-2">{citation.excerpt}</p>
                    </button>
                  );
                })}
              </section>
            ))
          )}
        </div>

        <div className="mt-auto pt-5">
          <div className="rounded-[12px] bg-[#111D36] p-4 text-[#F4F3F1]">
            <p className="text-[13px] font-medium text-white">Trazabilidad directa</p>
            <p className="mt-1 text-[12px] leading-[1.5] text-white/75">
              Cada cita de la conversación resalta aquí su pasaje literal para que lo revises antes de decidir.
            </p>
            <Link
              href="/revisor"
              className="mt-3 inline-flex items-center gap-1 text-[12px] text-[#BFD0EA] hover:underline"
            >
              Abrir en revisor y redline <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </aside>

      {editingDraft && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <p className="text-sm font-medium">Borrador del chat</p>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-fg"
                disabled={savingDraft}
                onClick={() => void saveEditedDraft()}
              >
                {savingDraft ? "Guardando…" : "Guardar en el mensaje"}
              </button>
              <button
                type="button"
                className="rounded-md border border-border px-3 py-1.5 text-sm"
                onClick={() => {
                  setDraftError(null);
                  setEditingDraft(null);
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
          {draftError && <p className="border-b border-border px-4 py-2 text-sm text-alto">{draftError}</p>}
          {/* Un solo editor: lo que se escribe aquí es lo que se guarda en el mensaje. */}
          <div className="min-h-0 flex-1">
            <WordEditor
              docId={`chat-${editingDraft.id}`}
              title="Borrador del chat"
              initialText={editingDraft.text}
              onChange={({ text }) => setEditedDraftText(text)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

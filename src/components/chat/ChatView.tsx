"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { SaveToCase } from "@/components/cases/SaveToCase";
import { SourceSelector } from "@/components/sources/SourceSelector";
import { selectedSourceNames, useSourceSelection } from "@/lib/sources/selection";
import { WordEditor } from "@/components/editor/WordEditor";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { newId, useWorkspace } from "@/lib/store/workspace";
import type { AgentStep, AttachmentMeta, ChatMessage, Citation } from "@/lib/types";

const QUICK_ACTIONS = [
  "Revisar contrato",
  "Redactar cláusula",
  "Buscar jurisprudencia",
  "Resumir expediente",
];

function renderInline(
  text: string,
  citations: Citation[] | undefined,
  onCite: (citation: Citation) => void,
  keyPrefix: string,
  allowBold = true,
) {
  const parts = text.split(allowBold ? /(\*\*[^*]+\*\*|\[\d+\])/g : /(\[\d+\])/g);
  return parts.map((part, index) => {
    const bold = allowBold ? part.match(/^\*\*([^*]+)\*\*$/) : null;
    if (bold) {
      return (
        <strong key={`${keyPrefix}-${index}`}>
          {renderInline(bold[1], citations, onCite, `${keyPrefix}-${index}`, false)}
        </strong>
      );
    }
    const cite = part.match(/^\[(\d+)\]$/);
    if (!cite) return <span key={`${keyPrefix}-${index}`}>{part}</span>;
    const citation = citations?.[Number(cite[1]) - 1];
    if (!citation) return <span key={`${keyPrefix}-${index}`}>{part}</span>;
    return (
      <button
        key={`${keyPrefix}-${index}`}
        type="button"
        className="mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded bg-tinta-subtle px-1 text-[11px] font-semibold text-tinta"
        onClick={() => onCite(citation)}
        aria-label={`Abrir cita ${cite[1]}: ${citation.title}`}
      >
        {cite[1]}
      </button>
    );
  });
}

function renderContent(content: string, citations: Citation[] | undefined, onCite: (citation: Citation) => void) {
  return content.split("\n").map((line, index) => (
    <span key={index} className="block min-h-[1.25em]">
      {renderInline(line, citations, onCite, String(index))}
    </span>
  ));
}

function StepTrace({ steps }: { steps: AgentStep[] }) {
  return (
    <ol className="mt-3 space-y-1.5 rounded-lg border border-line bg-bg px-3 py-2 text-xs">
      {steps.map((step) => (
        <li key={step.id} className="flex gap-2">
          <span
            className={cn(
              "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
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

export function ChatView() {
  const {
    activeConversation,
    activeMatter,
    appendMessage,
    replaceMessage,
    updateConversation,
    setSource,
    pendingPrompt,
    setPendingPrompt,
  } = useWorkspace();
  const [draft, setDraft] = useState("");
  const [editingDraft, setEditingDraft] = useState<{ id: string; text: string } | null>(null);
  const sourceSelection = useSourceSelection();
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation.messages.length, busy]);

  const composerValue = draft || pendingPrompt || "";

  const empty = activeConversation.messages.length === 0;

  async function extractFiles(files: FileList | File[]) {
    const next: AttachmentMeta[] = [];
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/extract", { method: "POST", body: form });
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

  async function send(text: string, approved = false, planMessageId?: string) {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setError(null);
    const conversationId = activeConversation.id;

    if (!approved) {
      appendMessage(conversationId, {
        id: newId("msg"),
        role: "user",
        content: message,
        createdAt: new Date().toISOString(),
        attachments,
      });
      setDraft("");
      setPendingPrompt(null);
    }

    try {
      if (!approved) {
        const planResponse = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            attachments,
            matterId: activeMatter.id,
            sourceNames: selectedSourceNames(sourceSelection),
            mode: "plan",
          }),
        });
        const planData = await planResponse.json();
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
          return;
        }
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          attachments,
          matterId: activeMatter.id,
          sourceNames: selectedSourceNames(sourceSelection),
          approved: true,
          mode: "execute",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo completar la consulta");

      const assistant: ChatMessage = {
        id: newId("msg"),
        role: "assistant",
        content: result.content,
        createdAt: new Date().toISOString(),
        citations: result.citations,
        steps: result.steps,
      };

      if (planMessageId) {
        replaceMessage(conversationId, planMessageId, assistant);
      } else {
        appendMessage(conversationId, assistant);
      }
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        status: "lista",
      }));
      setAttachments([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setBusy(false);
    }
  }

  const lastUserMessage = useMemo(
    () => [...activeConversation.messages].reverse().find((message) => message.role === "user"),
    [activeConversation.messages],
  );

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-8">
        {empty ? (
          <div className="mx-auto max-w-2xl pt-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
              {brand.name} · {activeMatter.code}
            </p>
            <h1 className="mt-2 font-serif text-3xl leading-tight">
              ¿Qué necesita el caso hoy?
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-2">
              El agente planifica, consulta fuentes y deja citas verificables. Usted aprueba las
              tareas largas y decide qué sale del estudio.
            </p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  className="rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm hover:bg-surface-2"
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
                  "rounded-xl border px-4 py-3",
                  message.role === "user"
                    ? "ml-8 border-line bg-surface-2"
                    : "mr-4 border-line bg-surface",
                )}
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
                  {message.role === "user" ? "Estudio" : brand.name}
                </p>
                <div className="mt-2 text-sm leading-6">
                  {renderContent(message.content, message.citations, setSource)}
                </div>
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
                      className="rounded-md border border-line px-3 py-1.5 text-xs"
                      onClick={() => setEditingDraft({ id: message.id, text: message.content })}
                    >
                      Editar borrador
                    </button>
                    <SaveToCase kind="escrito" title="Borrador del chat" body={message.content} href="/chat" />
                  </div>
                )}
                {message.pendingApproval && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-fg"
                      onClick={() =>
                        send(lastUserMessage?.content || composerValue, true, message.id)
                      }
                    >
                      Aprobar plan
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-line px-3 py-1.5 text-sm"
                      onClick={() =>
                        replaceMessage(activeConversation.id, message.id, {
                          ...message,
                          pendingApproval: false,
                          content: "Plan rechazado. Puede reformular el encargo.",
                          steps: message.plan?.map((step) => ({ ...step, status: "omitido" })),
                        })
                      }
                    >
                      Rechazar
                    </button>
                  </div>
                )}
              </article>
            ))}
            {busy && <p className="text-sm text-ink-2">El agente está trabajando…</p>}
            {error && <p className="text-sm text-alto">{error}</p>}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        className="border-t border-line bg-surface px-4 py-3 lg:px-8"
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
          <div className="mb-2">
            <SourceSelector compact />
          </div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action}
                type="button"
                className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-surface-2"
                onClick={() => setDraft(action)}
              >
                {action}
              </button>
            ))}
          </div>
          {attachments.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-2 text-xs">
              {attachments.map((file) => (
                <li key={file.id} className="rounded-md bg-surface-2 px-2 py-1">
                  {file.name}
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-end gap-2 rounded-xl border border-line bg-bg px-3 py-2">
            <button
              type="button"
              className="rounded-md p-2 hover:bg-surface-2"
              onClick={() => fileRef.current?.click()}
              aria-label="Adjuntar archivo"
            >
              <Paperclip size={16} />
            </button>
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
              rows={2}
              placeholder="Escriba un encargo o adjunte un contrato…"
              className="max-h-40 min-h-[48px] flex-1 resize-none bg-transparent text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-primary p-2 text-primary-fg disabled:opacity-50"
              disabled={busy || !composerValue.trim()}
              aria-label="Enviar"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </form>
      {editingDraft && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <p className="text-sm font-medium">Borrador del chat</p>
            <button type="button" className="rounded-md border border-border px-3 py-1.5 text-sm" onClick={() => setEditingDraft(null)}>
              Cerrar
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <WordEditor docId={`chat-${editingDraft.id}`} title="Borrador del chat" initialText={editingDraft.text} />
          </div>
        </div>
      )}
    </div>
  );
}

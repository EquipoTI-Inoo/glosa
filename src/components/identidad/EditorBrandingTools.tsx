"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { FileStack, Stamp } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { loadTemplatePreview, useBranding } from "@/lib/identidad/client-store";
import { buildPlaceholderValues, fillPlaceholders, unresolvedPlaceholders } from "@/lib/identidad/placeholders";
import { templateKindLabel, type DocTemplateView, type LetterheadChoice, type TemplateKind } from "@/lib/identidad/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useWorkspace } from "@/lib/store/workspace";
import { cn } from "@/lib/cn";

/**
 * Plantillas y hojas membretadas dentro del editor de escritos.
 * La hoja membretada elegida se recuerda por documento (localStorage, por usuario).
 */

export function letterheadStorageKey(docStorageKey: string) {
  return `${docStorageKey}.membrete`;
}

export function readStoredLetterhead(docStorageKey: string): LetterheadChoice {
  try {
    const raw = localStorage.getItem(letterheadStorageKey(docStorageKey));
    if (!raw) return { source: "none" };
    const parsed = JSON.parse(raw) as LetterheadChoice;
    if (parsed && typeof parsed === "object" && ["none", "firm", "client", "template"].includes(parsed.source)) return parsed;
  } catch {
    /* localStorage opcional */
  }
  return { source: "none" };
}

export function storeLetterhead(docStorageKey: string, choice: LetterheadChoice) {
  try {
    if (choice.source === "none") localStorage.removeItem(letterheadStorageKey(docStorageKey));
    else localStorage.setItem(letterheadStorageKey(docStorageKey), JSON.stringify(choice));
  } catch {
    /* localStorage opcional */
  }
}

function sameChoice(a: LetterheadChoice, b: LetterheadChoice) {
  if (a.source !== b.source) return false;
  if (a.source === "client" && b.source === "client") return a.clientId === b.clientId;
  if (a.source === "template" && b.source === "template") return a.templateId === b.templateId;
  return true;
}

const choiceBtn =
  "flex w-full min-w-0 items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-left text-sm transition hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B2F5B]/30";

function Choice({ active, onClick, children, hint }: { active: boolean; onClick: () => void; children: ReactNode; hint?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(choiceBtn, active ? "border-[#C2A15A] bg-[#C2A15A]/10 text-ink" : "border-border bg-card text-ink")}
    >
      <span className="min-w-0 break-words">{children}</span>
      {hint ? <span className="shrink-0 text-xs text-ink-3">{hint}</span> : null}
    </button>
  );
}

export function EditorBrandingTools({
  matterId,
  letterhead,
  onLetterheadChange,
  hasContent,
  onLoadTemplate,
}: {
  /** Caso del documento (p. ej. en la ficha del caso). Si falta, se usa el caso en contexto. */
  matterId?: string;
  letterhead: LetterheadChoice;
  onLetterheadChange: (choice: LetterheadChoice) => void;
  hasContent: () => boolean;
  /** Inserta el HTML de la plantilla en el editor. */
  onLoadTemplate: (html: string) => void;
}) {
  const branding = useBranding();
  const { cases, clients, contextMatter } = useWorkspace();
  const { session } = useAuth();
  const [open, setOpen] = useState<"none" | "letterhead" | "template">("none");
  const [kind, setKind] = useState<TemplateKind | "todos">("todos");
  const [pending, setPending] = useState<{ template: DocTemplateView; html: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const kindId = useId();

  const matter = useMemo(() => {
    if (matterId) return cases.find((item) => item.id === matterId) ?? null;
    return contextMatter;
  }, [matterId, cases, contextMatter]);
  const matterClient = matter ? clients.find((client) => client.id === matter.clientId) ?? null : null;

  const letterheads = branding.templates.filter((item) => item.kind === "membrete");
  const contentTemplates = branding.templates.filter((item) => item.kind !== "membrete" && item.format === "docx");
  const kinds = [...new Set(contentTemplates.map((item) => item.kind))];
  const visibleTemplates = contentTemplates.filter((item) => kind === "todos" || item.kind === kind);

  const clientName = (id: string | null) => (id ? clients.find((client) => client.id === id)?.name ?? "Cliente" : null);

  function choose(choice: LetterheadChoice) {
    onLetterheadChange(choice);
    setOpen("none");
  }

  async function pickTemplate(template: DocTemplateView) {
    setBusyId(template.id);
    setError(null);
    try {
      const preview = await loadTemplatePreview(template);
      const client = template.clientId ? clients.find((item) => item.id === template.clientId) ?? matterClient : matterClient;
      const values = buildPlaceholderValues({
        identity: branding.identity,
        firmName: branding.firmName,
        client,
        matter,
        userName: session?.name,
      });
      const html = fillPlaceholders(preview.bodyHtml || "<p></p>", values, (value) =>
        value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
      );
      const missing = unresolvedPlaceholders(html.replace(/<[^>]+>/g, " "));
      setNotice(missing.length ? `Quedaron campos por completar: ${missing.map((key) => `{{${key}}}`).join(", ")}.` : null);
      if (hasContent()) {
        setPending({ template, html });
        setOpen("none");
      } else {
        onLoadTemplate(html);
        setOpen("none");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir la plantilla.");
    } finally {
      setBusyId(null);
    }
  }

  const active = letterhead.source !== "none";

  return (
    <>
      <IconButton
        label="Usar plantilla"
        icon={<FileStack />}
        onClick={() => {
          setError(null);
          setOpen("template");
        }}
        className="h-9 min-w-9 sm:h-7 sm:min-w-7"
      />
      <IconButton
        label={active ? "Hoja membretada aplicada: cambiar" : "Usar hoja membretada"}
        icon={<Stamp />}
        aria-pressed={active}
        onClick={() => {
          setError(null);
          setOpen("letterhead");
        }}
        className={cn("h-9 min-w-9 sm:h-7 sm:min-w-7", active && "border-[#C2A15A] bg-[#C2A15A]/15 text-ink")}
      />
      {notice && (
        <span role="status" className="basis-full text-[11px] text-ink-2 sm:basis-auto">
          {notice}
        </span>
      )}

      <Dialog
        open={open === "letterhead"}
        title="Usar hoja membretada"
        description="El encabezado y el pie se muestran en el documento y se incluyen al exportar a Word."
        onClose={() => setOpen("none")}
      >
        <div className="space-y-2">
          <Choice active={letterhead.source === "none"} onClick={() => choose({ source: "none" })}>
            Sin hoja membretada
          </Choice>
          <Choice active={letterhead.source === "firm"} onClick={() => choose({ source: "firm" })} hint="Logo y datos">
            Membrete del estudio
          </Choice>
          {matterClient && (
            <Choice
              active={sameChoice(letterhead, { source: "client", clientId: matterClient.id })}
              onClick={() => choose({ source: "client", clientId: matterClient.id })}
              hint="Cliente del caso"
            >
              Membrete de {matterClient.name}
            </Choice>
          )}
          {letterheads.length > 0 && <p className="pt-2 text-xs font-medium uppercase tracking-wide text-ink-3">Hojas membretadas subidas</p>}
          {letterheads.map((item) => (
            <Choice
              key={item.id}
              active={sameChoice(letterhead, { source: "template", templateId: item.id })}
              onClick={() => choose({ source: "template", templateId: item.id })}
              hint={[templateKindLabel(item.kind), clientName(item.clientId), item.isDefault ? "Predeterminada" : null].filter(Boolean).join(" · ")}
            >
              {item.name}
            </Choice>
          ))}
          {branding.status === "ready" && letterheads.length === 0 && (
            <p className="text-xs text-ink-3">
              Aún no hay hojas membretadas subidas. Puedes usar el membrete del estudio o subir una en Identidad y plantillas.
            </p>
          )}
          {branding.status === "loading" && <p className="text-xs text-ink-3">Cargando hojas membretadas…</p>}
          {branding.status === "error" && <p role="alert" className="text-xs text-alto">{branding.error}</p>}
        </div>
      </Dialog>

      <Dialog
        open={open === "template"}
        title="Usar plantilla"
        description="La plantilla llena el editor. Los campos como {{cliente}} o {{expediente}} se completan con los datos del caso."
        onClose={() => setOpen("none")}
      >
        {kinds.length > 1 && (
          <div className="mb-3">
            <label htmlFor={kindId} className="sr-only">Filtrar por tipo</label>
            <select
              id={kindId}
              value={kind}
              onChange={(event) => setKind(event.target.value as TemplateKind | "todos")}
              className="h-9 max-w-full rounded-[10px] border border-border bg-surface px-2 text-sm"
            >
              <option value="todos">Todos los tipos</option>
              {kinds.map((item) => (
                <option key={item} value={item}>{templateKindLabel(item)}</option>
              ))}
            </select>
          </div>
        )}
        {error && <p role="alert" className="mb-2 text-sm text-alto">{error}</p>}
        {branding.status === "loading" && <p className="text-sm text-ink-2">Cargando plantillas…</p>}
        {branding.status === "error" && <p role="alert" className="text-sm text-alto">{branding.error}</p>}
        {branding.status === "ready" && visibleTemplates.length === 0 && (
          <p className="text-sm text-ink-2">Aún no hay plantillas de oficio, escrito, contrato o carta. Súbelas en Identidad y plantillas.</p>
        )}
        <div className="space-y-2">
          {visibleTemplates.map((item) => (
            <Choice
              key={item.id}
              active={false}
              onClick={() => void pickTemplate(item)}
              hint={[templateKindLabel(item.kind), clientName(item.clientId), item.isDefault ? "Predeterminada" : null].filter(Boolean).join(" · ")}
            >
              {busyId === item.id ? "Abriendo…" : item.name}
            </Choice>
          ))}
        </div>
      </Dialog>

      <Dialog
        open={Boolean(pending)}
        role="alertdialog"
        size="sm"
        title="¿Reemplazar el contenido del editor?"
        description={pending ? `El editor ya tiene texto. «${pending.template.name}» lo reemplazará.` : undefined}
        onClose={() => setPending(null)}
        footer={
          <>
            <button type="button" data-autofocus className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setPending(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
              onClick={() => {
                if (pending) onLoadTemplate(pending.html);
                setPending(null);
              }}
            >
              Reemplazar
            </button>
          </>
        }
      />
    </>
  );
}

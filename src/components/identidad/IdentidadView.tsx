"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Building2,
  Download,
  Ellipsis,
  Eye,
  FileText,
  FileType2,
  Pencil,
  RefreshCw,
  Search,
  Star,
  StarOff,
  Stamp,
  Trash2,
  Upload,
} from "lucide-react";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { LetterheadHtmlPreview } from "@/components/identidad/Letterhead";
import { LogoUploader } from "@/components/identidad/LogoUploader";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { LoadError, SkeletonRows } from "@/components/ui/LoadState";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { compactErrors, emailError, hasErrors, phoneError, taxIdError, type FieldErrors } from "@/lib/forms/validate";
import {
  formatBytes,
  loadTemplatePreview,
  reloadBranding,
  sendBranding,
  useBranding,
  type TemplatePreview,
} from "@/lib/identidad/client-store";
import { PLACEHOLDER_HELP } from "@/lib/identidad/placeholders";
import { TEMPLATE_KINDS, templateKindLabel, type DocTemplateView, type FirmIdentity, type TemplateKind } from "@/lib/identidad/types";
import { useWorkspace } from "@/lib/store/workspace";
import { cn } from "@/lib/cn";

const input =
  "mt-1 h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-[#1B2F5B] focus-visible:ring-2 focus-visible:ring-[#1B2F5B]/25 aria-[invalid=true]:border-alto read-only:bg-surface-2 read-only:text-ink-2";
const primaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60";
const secondaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-muted disabled:opacity-60";

const TEMPLATE_ACCEPT = ".docx,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf";
const MAX_TEMPLATE = 10 * 1024 * 1024;

type Feedback = { kind: "ok" | "error"; text: string } | null;

function Message({ feedback, className }: { feedback: Feedback; className?: string }) {
  if (!feedback) return null;
  return (
    <p role={feedback.kind === "error" ? "alert" : "status"} className={cn("text-sm", feedback.kind === "error" ? "text-alto" : "text-bajo", className)}>
      {feedback.text}
    </p>
  );
}

function Section({ icon, title, description, actions, children }: { icon: ReactNode; title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="min-w-0 rounded-[14px] border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#0A1428] text-[#DCCFA6]">
            {icon}
          </span>
          <div className="min-w-0">
            <h2 id={headingId} className="font-display text-[16px] font-bold text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-[13px] text-ink-2">{description}</p> : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function websiteError(value: string) {
  const clean = value.trim().replace(/^https?:\/\//i, "");
  if (!clean) return null;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(clean) ? null : "Ingresa una web válida, por ejemplo www.estudio.pe.";
}

// ─── Identidad del estudio ─────────────────────────────────────────────────

type IdentityField = "legalName" | "ruc" | "address" | "phone" | "email" | "website";

const FIELDS: Array<{ key: IdentityField; label: string; placeholder: string; autoComplete?: string; inputMode?: "numeric" | "email" | "tel" | "url"; wide?: boolean }> = [
  { key: "legalName", label: "Razón social", placeholder: "Estudio Ejemplo Abogados S. Civil de R. L.", autoComplete: "organization", wide: true },
  { key: "ruc", label: "RUC", placeholder: "11 dígitos", inputMode: "numeric" },
  { key: "phone", label: "Teléfono", placeholder: "+51 1 400 0000", autoComplete: "tel", inputMode: "tel" },
  { key: "address", label: "Dirección", placeholder: "Av. … 123, of. 4, San Isidro, Lima", autoComplete: "street-address", wide: true },
  { key: "email", label: "Correo", placeholder: "contacto@estudio.pe", autoComplete: "email", inputMode: "email" },
  { key: "website", label: "Web", placeholder: "www.estudio.pe", autoComplete: "url", inputMode: "url" },
];

function IdentityForm({ identity, canEdit }: { identity: FirmIdentity; canEdit: boolean }) {
  const [draft, setDraft] = useState<Record<IdentityField, string>>(() => ({
    legalName: identity.legalName,
    ruc: identity.ruc,
    address: identity.address,
    phone: identity.phone,
    email: identity.email,
    website: identity.website,
  }));
  const [errors, setErrors] = useState<FieldErrors<IdentityField>>({});
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const baseId = useId();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = compactErrors<IdentityField>({
      legalName: null,
      ruc: taxIdError(draft.ruc, "ruc"),
      address: null,
      phone: phoneError(draft.phone),
      email: emailError(draft.email),
      website: websiteError(draft.website),
    });
    setErrors(next);
    setFeedback(null);
    if (hasErrors(next)) {
      setFeedback({ kind: "error", text: "Revisa los campos marcados." });
      return;
    }
    setBusy(true);
    const result = await sendBranding("/api/identidad", { method: "PUT", json: draft });
    setBusy(false);
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.data.error || "No se pudieron guardar los datos." });
      return;
    }
    setFeedback({ kind: "ok", text: "Datos de membrete guardados." });
    void reloadBranding();
  }

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="mt-5 grid gap-x-4 gap-y-3 md:grid-cols-2">
      {FIELDS.map((field) => {
        const id = `${baseId}-${field.key}`;
        const errorId = `${id}-error`;
        return (
          <div key={field.key} className={cn("min-w-0", field.wide && "md:col-span-2")}>
            <label htmlFor={id} className="block text-[13px] font-medium text-ink">
              {field.label} <span className="font-normal text-ink-3">(opcional)</span>
            </label>
            <input
              id={id}
              value={draft[field.key]}
              readOnly={!canEdit}
              placeholder={canEdit ? field.placeholder : "—"}
              autoComplete={field.autoComplete}
              inputMode={field.inputMode}
              aria-invalid={Boolean(errors[field.key]) || undefined}
              aria-describedby={errors[field.key] ? errorId : undefined}
              onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
              className={input}
            />
            {errors[field.key] && (
              <p id={errorId} className="mt-1 text-xs text-alto">
                {errors[field.key]}
              </p>
            )}
          </div>
        );
      })}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button type="submit" disabled={busy} className={primaryBtn}>
            {busy ? "Guardando…" : "Guardar datos"}
          </button>
          <Message feedback={feedback} />
        </div>
      )}
    </form>
  );
}

// ─── Plantillas ────────────────────────────────────────────────────────────

function precheckTemplate(file: File) {
  if (!/\.(docx|pdf)$/i.test(file.name)) return "Use un documento Word (.docx) o un PDF de referencia.";
  if (file.size > MAX_TEMPLATE) return "La plantilla supera el tamaño máximo de 10 MB.";
  if (!file.size) return "El archivo está vacío.";
  return null;
}

function UploadDialog({ open, onClose, clients }: { open: boolean; onClose: () => void; clients: { id: string; name: string }[] }) {
  const baseId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TemplateKind>("membrete");
  const [clientId, setClientId] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setFile(null);
    setName("");
    setKind("membrete");
    setClientId("");
    setIsDefault(false);
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Elige un archivo .docx o .pdf.");
      return;
    }
    const problem = precheckTemplate(file);
    if (problem) {
      setError(problem);
      return;
    }
    if (!name.trim()) {
      setError("Indica un nombre para la plantilla.");
      return;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("file", file);
    form.set("name", name.trim());
    form.set("kind", kind);
    form.set("clientId", clientId);
    form.set("isDefault", String(isDefault));
    const result = await sendBranding("/api/plantillas", { method: "POST", form });
    setBusy(false);
    if (!result.ok) {
      setError(result.data.error || "No se pudo subir la plantilla.");
      return;
    }
    await reloadBranding();
    reset();
    onClose();
  }

  return (
    <Dialog
      open={open}
      title="Subir plantilla u hoja membretada"
      description="Word (.docx) para usarla al redactar. PDF solo como referencia visual."
      onClose={() => {
        reset();
        onClose();
      }}
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="grid gap-3">
        <div>
          <label htmlFor={`${baseId}-file`} className="block text-[13px] font-medium">Archivo</label>
          <input
            id={`${baseId}-file`}
            type="file"
            accept={TEMPLATE_ACCEPT}
            data-autofocus
            className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              setFile(next);
              setError(next ? precheckTemplate(next) : null);
              if (next && !name) setName(next.name.replace(/\.(docx|pdf)$/i, "").replace(/[_-]+/g, " ").slice(0, 120));
            }}
          />
          <p className="mt-1 text-xs text-ink-3">Máximo 10 MB. En hojas membretadas se conservan encabezado, pie, márgenes e imágenes.</p>
        </div>
        <div>
          <label htmlFor={`${baseId}-name`} className="block text-[13px] font-medium">Nombre</label>
          <input id={`${baseId}-name`} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} className={input} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${baseId}-kind`} className="block text-[13px] font-medium">Tipo</label>
            <select id={`${baseId}-kind`} value={kind} onChange={(event) => setKind(event.target.value as TemplateKind)} className={input}>
              {TEMPLATE_KINDS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${baseId}-client`} className="block text-[13px] font-medium">Cliente (opcional)</label>
            <select id={`${baseId}-client`} value={clientId} onChange={(event) => setClientId(event.target.value)} className={input}>
              <option value="">Todo el estudio</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} className="mt-1" />
          <span>
            Usar como predeterminada de este tipo{clientId ? " para este cliente" : ""}
            <span className="block text-xs text-ink-3">Aparece primero en el editor. Reemplaza a la predeterminada anterior.</span>
          </span>
        </label>
        {error && <p role="alert" className="text-sm text-alto">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" className={secondaryBtn} onClick={() => { reset(); onClose(); }}>Cancelar</button>
          <button type="submit" disabled={busy} className={primaryBtn}>
            <Upload size={15} aria-hidden="true" />
            {busy ? "Subiendo…" : "Subir"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function RenameDialog({ template, onClose, onDone }: { template: DocTemplateView | null; onClose: () => void; onDone: (text: string) => void }) {
  const baseId = useId();
  const [name, setName] = useState(template?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forId, setForId] = useState(template?.id);
  if (template?.id !== forId) {
    setForId(template?.id);
    setName(template?.name ?? "");
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!template) return;
    if (!name.trim()) {
      setError("El nombre no puede quedar vacío.");
      return;
    }
    setBusy(true);
    const result = await sendBranding(`/api/plantillas/${encodeURIComponent(template.id)}`, { method: "PATCH", json: { name: name.trim() } });
    setBusy(false);
    if (!result.ok) {
      setError(result.data.error || "No se pudo renombrar.");
      return;
    }
    await reloadBranding();
    onDone(`Plantilla renombrada a «${name.trim()}».`);
  }

  return (
    <Dialog open={Boolean(template)} size="sm" title="Renombrar plantilla" onClose={onClose}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="grid gap-3">
        <div>
          <label htmlFor={`${baseId}-name`} className="block text-[13px] font-medium">Nombre</label>
          <input id={`${baseId}-name`} data-autofocus value={name} maxLength={120} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(error) || undefined} className={input} />
        </div>
        {error && <p role="alert" className="text-sm text-alto">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondaryBtn} onClick={onClose}>Cancelar</button>
          <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Guardando…" : "Guardar"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function PreviewDialog({ template, onClose }: { template: DocTemplateView | null; onClose: () => void }) {
  const [state, setState] = useState<{ key: string; preview: TemplatePreview | null; error: string | null } | null>(null);
  const key = template ? `${template.id}:${template.assetId}` : "";

  useEffect(() => {
    if (!template || template.format !== "docx") return;
    let alive = true;
    const requestKey = `${template.id}:${template.assetId}`;
    loadTemplatePreview(template)
      .then((preview) => alive && setState({ key: requestKey, preview, error: null }))
      .catch((error: Error) => alive && setState({ key: requestKey, preview: null, error: error.message }));
    return () => {
      alive = false;
    };
  }, [template]);

  const current = template && state?.key === key ? state : null;
  return (
    <Dialog open={Boolean(template)} size="lg" title={template ? `Vista previa: ${template.name}` : "Vista previa"} description={template ? `${templateKindLabel(template.kind)} · ${template.fileName}` : undefined} onClose={onClose}>
      {template?.format === "pdf" ? (
        <div className="space-y-3 text-sm text-ink-2">
          <p>Este PDF es una referencia visual. Al exportar con esta hoja, LexIA usa el logo y los datos guardados para el encabezado y el pie.</p>
          <a className={secondaryBtn} href={`/api/identidad/archivos/${encodeURIComponent(template.assetId)}?descargar=1`}>
            <Download size={15} aria-hidden="true" />
            Descargar PDF
          </a>
        </div>
      ) : current?.error ? (
        <p role="alert" className="text-sm text-alto">{current.error}</p>
      ) : current?.preview ? (
        <div className="max-h-[70vh] overflow-auto rounded-[12px] bg-surface-2 p-2 sm:p-4">
          <LetterheadHtmlPreview preview={current.preview} />
          <p className="mt-2 text-center text-xs text-ink-3">Vista aproximada. El .docx exportado conserva el diseño original.</p>
        </div>
      ) : (
        <p role="status" className="text-sm text-ink-2">Preparando la vista previa…</p>
      )}
    </Dialog>
  );
}

function TemplateLibrary({ templates, canEdit, status, error }: { templates: DocTemplateView[]; canEdit: boolean; status: string; error: string | null }) {
  const { clients } = useWorkspace();
  const baseId = useId();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [client, setClient] = useState("");
  const [uploading, setUploading] = useState(false);
  const [renaming, setRenaming] = useState<DocTemplateView | null>(null);
  const [previewing, setPreviewing] = useState<DocTemplateView | null>(null);
  const [deleting, setDeleting] = useState<DocTemplateView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<DocTemplateView | null>(null);

  const clientName = (id: string | null) => (id ? (clients.find((item) => item.id === id)?.name ?? "Cliente") : null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates
      .filter((item) => !kind || item.kind === kind)
      .filter((item) => !client || (client === "estudio" ? !item.clientId : item.clientId === client))
      .filter((item) => !q || `${item.name} ${item.fileName} ${clientName(item.clientId) ?? ""}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name, "es"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, query, kind, client, clients]);

  async function toggleDefault(template: DocTemplateView) {
    setBusyId(template.id);
    setFeedback(null);
    const result = await sendBranding(`/api/plantillas/${encodeURIComponent(template.id)}`, { method: "PATCH", json: { isDefault: !template.isDefault } });
    setBusyId(null);
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.data.error || "No se pudo cambiar la predeterminada." });
      return;
    }
    await reloadBranding();
    setFeedback({ kind: "ok", text: template.isDefault ? `«${template.name}» ya no es predeterminada.` : `«${template.name}» es ahora la predeterminada.` });
  }

  async function replaceFile(file: File) {
    const template = replaceTarget.current;
    replaceTarget.current = null;
    if (!template) return;
    const problem = precheckTemplate(file);
    if (problem) {
      setFeedback({ kind: "error", text: problem });
      return;
    }
    setBusyId(template.id);
    setFeedback(null);
    const form = new FormData();
    form.set("file", file);
    const result = await sendBranding(`/api/plantillas/${encodeURIComponent(template.id)}/archivo`, { method: "POST", form });
    setBusyId(null);
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.data.error || "No se pudo reemplazar el archivo." });
      return;
    }
    await reloadBranding();
    setFeedback({ kind: "ok", text: `Archivo de «${template.name}» reemplazado.` });
  }

  async function confirmDelete() {
    const template = deleting;
    setDeleting(null);
    if (!template) return;
    setBusyId(template.id);
    const result = await sendBranding(`/api/plantillas/${encodeURIComponent(template.id)}`, { method: "DELETE" });
    setBusyId(null);
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.data.error || "No se pudo eliminar." });
      return;
    }
    await reloadBranding();
    setFeedback({ kind: "ok", text: `«${template.name}» eliminada.` });
  }

  function onMenu(template: DocTemplateView, id: string) {
    if (id === "rename") setRenaming(template);
    else if (id === "default") void toggleDefault(template);
    else if (id === "replace") {
      replaceTarget.current = template;
      replaceInput.current?.click();
    } else if (id === "download") {
      const link = document.createElement("a");
      link.href = `/api/identidad/archivos/${encodeURIComponent(template.assetId)}?descargar=1`;
      link.download = template.fileName;
      link.click();
    } else if (id === "delete") setDeleting(template);
  }

  const filterSelect = "h-10 w-full min-w-0 rounded-[10px] border border-border bg-surface px-3 text-sm text-ink";

  return (
    <Section
      icon={<Stamp size={17} />}
      title="Plantillas y hojas membretadas"
      description="Úsalas desde el editor con «Usar plantilla» y «Usar hoja membretada»."
      actions={
        canEdit ? <IconButton label="Subir plantilla" text="Subir plantilla" icon={<Upload />} variant="primary" onClick={() => setUploading(true)} /> : undefined
      }
    >
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,190px)_minmax(0,220px)]">
        <div className="relative min-w-0">
          <label htmlFor={`${baseId}-q`} className="sr-only">Buscar plantilla</label>
          <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input id={`${baseId}-q`} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre o archivo" className={cn(filterSelect, "pl-9")} />
        </div>
        <div className="min-w-0">
          <label htmlFor={`${baseId}-kind`} className="sr-only">Filtrar por tipo</label>
          <select id={`${baseId}-kind`} value={kind} onChange={(event) => setKind(event.target.value)} className={filterSelect}>
            <option value="">Todos los tipos</option>
            {TEMPLATE_KINDS.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${baseId}-client`} className="sr-only">Filtrar por cliente</label>
          <select id={`${baseId}-client`} value={client} onChange={(event) => setClient(event.target.value)} className={filterSelect}>
            <option value="">Estudio y clientes</option>
            <option value="estudio">Solo del estudio</option>
            {clients.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
      </div>

      <Message feedback={feedback} className="mt-3" />
      <input
        ref={replaceInput}
        type="file"
        accept={TEMPLATE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void replaceFile(file);
          else replaceTarget.current = null;
        }}
      />

      {status === "loading" || status === "idle" ? (
        <SkeletonRows className="mt-4" count={3} label="Cargando plantillas…" />
      ) : status === "error" ? (
        <LoadError className="mt-4" message={error || "No se pudieron cargar las plantillas."} onRetry={() => void reloadBranding()} />
      ) : templates.length === 0 ? (
        <div className="mt-4 rounded-[12px] border border-dashed border-border px-4 py-8 text-center text-sm text-ink-2">
          <p>Aún no hay plantillas ni hojas membretadas.</p>
          {canEdit && <p className="mt-1 text-ink-3">Sube tu hoja membretada en Word para usarla al exportar.</p>}
        </div>
      ) : visible.length === 0 ? (
        <p role="status" className="mt-4 rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-ink-3">
          Ninguna plantilla coincide con la búsqueda o los filtros.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-[12px] border border-border" aria-label="Plantillas del estudio">
          {visible.map((template) => {
            const owner = clientName(template.clientId);
            const menuItems = [
              ...(canEdit
                ? [
                    { id: "rename", name: "Renombrar", icon: <Pencil /> },
                    { id: "replace", name: "Reemplazar archivo", icon: <RefreshCw /> },
                    {
                      id: "default",
                      name: template.isDefault ? "Quitar como predeterminada" : "Marcar como predeterminada",
                      icon: template.isDefault ? <StarOff /> : <Star />,
                    },
                  ]
                : []),
              { id: "download", name: "Descargar", icon: <Download /> },
              ...(canEdit ? [{ id: "delete", name: "Eliminar", icon: <Trash2 /> }] : []),
            ];
            return (
              <li key={template.id} className="flex min-w-0 items-center gap-3 px-3 py-3 sm:px-4" aria-busy={busyId === template.id || undefined}>
                {owner ? (
                  <ClientAvatar name={owner} logoAssetId={clients.find((item) => item.id === template.clientId)?.logoAssetId} size="sm" decorative />
                ) : (
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-surface-2 text-ink-2">
                    {template.format === "pdf" ? <FileType2 size={16} /> : <FileText size={16} />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 break-words text-sm font-medium text-ink">{template.name}</span>
                    {template.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#C2A15A]/15 px-1.5 py-0.5 text-[11px] font-medium text-[#7A5C1E] dark:text-[#DCCFA6]">
                        <Star size={11} aria-hidden="true" className="fill-current" />
                        Predeterminada
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 break-words text-xs text-ink-3">
                    {templateKindLabel(template.kind)} · {owner ?? "Todo el estudio"} · {template.format.toUpperCase()} · {formatBytes(template.size)}
                  </p>
                </div>
                <IconButton label={`Vista previa de ${template.name}`} title="Vista previa" icon={<Eye />} onClick={() => setPreviewing(template)} />
                <ActionMenu label={`Más acciones para ${template.name}`} menuLabel={`Acciones de ${template.name}`} icon={<Ellipsis />} items={menuItems} onSelect={(id) => onMenu(template, id)} />
              </li>
            );
          })}
        </ul>
      )}

      <UploadDialog open={uploading} onClose={() => setUploading(false)} clients={clients} />
      <RenameDialog
        template={renaming}
        onClose={() => setRenaming(null)}
        onDone={(text) => {
          setRenaming(null);
          setFeedback({ kind: "ok", text });
        }}
      />
      <PreviewDialog template={previewing} onClose={() => setPreviewing(null)} />
      <Dialog
        open={Boolean(deleting)}
        role="alertdialog"
        size="sm"
        title="¿Eliminar la plantilla?"
        description={deleting ? `Se eliminará «${deleting.name}» y su archivo. Los documentos ya exportados no cambian.` : undefined}
        onClose={() => setDeleting(null)}
        footer={
          <>
            <button type="button" data-autofocus className={secondaryBtn} onClick={() => setDeleting(null)}>Cancelar</button>
            <button type="button" className="inline-flex items-center gap-1.5 rounded-[10px] bg-alto px-3.5 py-2 text-sm font-medium text-white" onClick={() => void confirmDelete()}>
              <Trash2 size={15} aria-hidden="true" />
              Eliminar
            </button>
          </>
        }
      />
    </Section>
  );
}

// ─── Página ────────────────────────────────────────────────────────────────

export function IdentidadView() {
  const branding = useBranding();
  const ready = branding.status === "ready";
  const displayName = branding.identity.legalName || branding.firmName || "Estudio";

  return (
    <Page className="mx-auto w-full max-w-5xl">
      <PageHeader
        title="Identidad y plantillas"
        description="Logo y datos del estudio, hojas membretadas y plantillas para tus oficios y escritos."
        help={
          <div className="space-y-2">
            <p>
              Sube tu hoja membretada en Word (.docx): al exportar desde el editor, LexIA usa ese archivo como base y conserva su encabezado, pie,
              márgenes, estilos e imágenes. Escribe <code className="font-mono">{"{{contenido}}"}</code> en el cuerpo para indicar dónde va el texto.
            </p>
            <p>Campos que se completan solos en plantillas y membretes:</p>
            <ul className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
              {PLACEHOLDER_HELP.map((item) => (
                <li key={item.key}>
                  <code className="font-mono text-ink">{`{{${item.key}}}`}</code> · {item.label}
                </li>
              ))}
            </ul>
          </div>
        }
      />

      {ready && !branding.canEdit && (
        <p role="note" className="mt-4 rounded-[12px] border border-border bg-surface-2 px-4 py-3 text-sm text-ink-2">
          Solo el administrador o un socio pueden editar la identidad y las plantillas. Tú puedes verlas y usarlas al redactar.
        </p>
      )}

      <div className="mt-6 space-y-5">
        <Section icon={<Building2 size={17} />} title="Identidad del estudio" description="El logo y los datos aparecen en el membrete de tus documentos.">
          {branding.status === "error" ? (
            <LoadError message={branding.error || "No se pudo cargar la identidad del estudio."} onRetry={() => void reloadBranding()} />
          ) : !ready ? (
            <SkeletonRows count={2} label="Cargando identidad del estudio…" />
          ) : (
            <>
              <LogoUploader
                name={displayName}
                logoAssetId={branding.identity.logoAssetId}
                canEdit={branding.canEdit}
                uploadUrl="/api/identidad/logo"
                label="Logo del estudio"
                variant="wide"
                onChanged={() => void reloadBranding()}
              />
              <IdentityForm identity={branding.identity} canEdit={branding.canEdit} />
            </>
          )}
        </Section>

        <TemplateLibrary templates={branding.templates} canEdit={branding.canEdit} status={branding.status} error={branding.error} />
      </div>
    </Page>
  );
}

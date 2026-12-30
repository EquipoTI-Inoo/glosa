"use client";

import { useId, useRef, useState } from "react";
import { ImageUp, Trash2 } from "lucide-react";
import { ClientAvatar } from "@/components/identidad/ClientAvatar";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { sendBranding } from "@/lib/identidad/client-store";
import { cn } from "@/lib/cn";

export const LOGO_ACCEPT = ".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml";
const MAX_LOGO = 2 * 1024 * 1024;

/** Comprobación rápida en el navegador (el servidor vuelve a validar el contenido real). */
export function precheckLogo(file: File): string | null {
  if (!/\.(png|jpe?g|svg)$/i.test(file.name)) return "Use un logo PNG, JPG o SVG.";
  if (file.size > MAX_LOGO) return "El logo supera el tamaño máximo de 2 MB.";
  if (!file.size) return "El archivo está vacío.";
  return null;
}

export function LogoUploader({
  name,
  logoAssetId,
  canEdit,
  uploadUrl,
  label,
  variant = "avatar",
  onChanged,
}: {
  name: string;
  logoAssetId: string | null;
  canEdit: boolean;
  /** POST para subir y DELETE para quitar. */
  uploadUrl: string;
  label: string;
  variant?: "avatar" | "wide";
  onChanged: (assetId: string | null) => void;
}) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function upload(file: File) {
    const problem = precheckLogo(file);
    if (problem) {
      setMessage({ kind: "error", text: problem });
      return;
    }
    setBusy(true);
    setMessage(null);
    const form = new FormData();
    form.set("file", file);
    const result = await sendBranding<{ logoAssetId?: string }>(uploadUrl, { method: "POST", form });
    setBusy(false);
    if (!result.ok || !result.data.logoAssetId) {
      setMessage({ kind: "error", text: result.data.error || "No se pudo subir el logo." });
      return;
    }
    onChanged(result.data.logoAssetId);
    setMessage({ kind: "ok", text: "Logo actualizado." });
  }

  async function remove() {
    setConfirming(false);
    setBusy(true);
    setMessage(null);
    const result = await sendBranding(uploadUrl, { method: "DELETE" });
    setBusy(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.data.error || "No se pudo quitar el logo." });
      return;
    }
    onChanged(null);
    setMessage({ kind: "ok", text: "Logo quitado. Se mostrarán las iniciales." });
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      {variant === "wide" && logoAssetId ? (
        <span className="inline-flex h-20 min-w-[120px] max-w-[260px] items-center justify-center rounded-[12px] border border-border bg-white px-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/identidad/archivos/${encodeURIComponent(logoAssetId)}`}
            alt={`Logo de ${name}`}
            className="max-h-16 max-w-full object-contain"
          />
        </span>
      ) : (
        <ClientAvatar name={name} logoAssetId={logoAssetId} size="lg" />
      )}
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-medium text-ink">{label}</p>
        {canEdit ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                id={inputId}
                type="file"
                accept={LOGO_ACCEPT}
                className="sr-only"
                aria-describedby={hintId}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void upload(file);
                }}
              />
              <IconButton
                label={logoAssetId ? "Cambiar logo" : "Subir logo"}
                text={busy ? "Subiendo…" : logoAssetId ? "Cambiar logo" : "Subir logo"}
                icon={<ImageUp />}
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              />
              {logoAssetId && (
                <IconButton label="Quitar logo" icon={<Trash2 />} disabled={busy} onClick={() => setConfirming(true)} />
              )}
            </div>
            <p id={hintId} className="text-xs text-ink-3">PNG, JPG o SVG · máximo 2 MB.</p>
          </>
        ) : (
          <p className="text-xs text-ink-3">{logoAssetId ? "Logo cargado." : "Sin logo: se muestran las iniciales."}</p>
        )}
        {message && (
          <p role={message.kind === "error" ? "alert" : "status"} className={cn("text-xs", message.kind === "error" ? "text-alto" : "text-bajo")}>
            {message.text}
          </p>
        )}
      </div>
      <Dialog
        open={confirming}
        role="alertdialog"
        size="sm"
        title="¿Quitar el logo?"
        description={`Se quitará el logo de ${name}. Podrás subir otro cuando quieras.`}
        onClose={() => setConfirming(false)}
        footer={
          <>
            <button type="button" data-autofocus className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setConfirming(false)}>
              Cancelar
            </button>
            <button type="button" className="rounded-md bg-alto px-3 py-2 text-sm text-white" onClick={() => void remove()}>
              Quitar logo
            </button>
          </>
        }
      />
    </div>
  );
}

"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

const MIN_LENGTH = 10;

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    firstField.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function close() {
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
    setDone(null);
    onClose();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(null);
    if (next.length < MIN_LENGTH) {
      setError(`La nueva contraseña debe tener al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (next !== confirm) {
      setError("La confirmación no coincide con la nueva contraseña.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        setError(data.error || "No se pudo cambiar la contraseña.");
        return;
      }
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(data.message || "Contraseña actualizada.");
    } catch {
      setError("No hay conexión con el servidor.");
    } finally {
      setBusy(false);
    }
  }

  const field =
    "mt-1 h-10 w-full rounded-[10px] border border-border bg-card px-3 text-sm text-ink outline-none focus:border-[#6D3BE6]";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 px-4" onClick={close}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="cambiar-clave-titulo"
        onSubmit={onSubmit}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-[16px] border border-border bg-background p-5 text-ink shadow-xl"
      >
        <h2 id="cambiar-clave-titulo" className="font-display text-lg font-bold">
          Cambiar contraseña
        </h2>
        <p className="mt-1 text-xs text-ink-2">Mínimo {MIN_LENGTH} caracteres. Se cerrarán tus otras sesiones abiertas.</p>
        <label className="mt-4 block text-xs font-medium">
          Contraseña actual
          <input
            ref={firstField}
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            className={field}
            required
          />
        </label>
        <label className="mt-3 block text-xs font-medium">
          Nueva contraseña
          <input
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
            className={field}
            minLength={MIN_LENGTH}
            required
          />
        </label>
        <label className="mt-3 block text-xs font-medium">
          Confirmar nueva contraseña
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={field}
            minLength={MIN_LENGTH}
            required
          />
        </label>
        {error && <p className="mt-3 text-sm text-alto">{error}</p>}
        {done && <p className="mt-3 text-sm text-bajo">{done}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={close}>
            Cerrar
          </button>
          <button type="submit" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-fg" disabled={busy}>
            {busy ? "Guardando…" : "Guardar contraseña"}
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Piezas comunes del Equipo IA y del estudio de agentes, con la estética LexIA v6 AGG. */

const BTN =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[12px] px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";

export const btn = {
  main: cn(BTN, "bg-primary text-primary-fg shadow-[0_10px_24px_-14px_rgba(109,59,230,0.8)] hover:bg-primary-hover"),
  soft: cn(BTN, "border border-border-strong bg-card text-ink hover:bg-surface-2"),
  ghost: cn(BTN, "text-ink-2 hover:bg-surface-2 hover:text-ink"),
  danger: cn(BTN, "border border-risk-high-line bg-risk-high-soft text-risk-high hover:brightness-95"),
  sm: "min-h-8 px-3 text-[13px]",
};

export const input =
  "w-full min-w-0 rounded-[12px] border border-input bg-card px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30";

export const card = "rounded-[20px] border border-border bg-card shadow-sm";

export function Badge({ tone = "plain", children }: { tone?: "plain" | "violet" | "warn" | "ok" | "bad"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[8px] px-2 py-0.5 text-[12px] font-medium whitespace-nowrap",
        tone === "plain" && "bg-surface-2 text-ink-2",
        tone === "violet" && "bg-primary-subtle text-primary-text",
        tone === "warn" && "bg-risk-medium-soft text-risk-medium",
        tone === "ok" && "bg-risk-low-soft text-risk-low",
        tone === "bad" && "bg-risk-high-soft text-risk-high",
      )}
    >
      {children}
    </span>
  );
}

/** Campo con etiqueta, ayuda opcional y asociación accesible (id/aria-describedby). */
export function Field({
  label,
  hint,
  optional,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: (props: { id: string; "aria-describedby"?: string }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const hintId = `${id}-ayuda`;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {optional ? <span className="ml-1.5 font-normal text-ink-3">(opcional)</span> : null}
      </label>
      {children({ id, "aria-describedby": hint ? hintId : undefined })}
      {hint ? (
        <p id={hintId} className="mt-1.5 text-[13px] leading-5 text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Interruptor accesible (button role="switch"). */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
        checked ? "bg-primary" : "bg-surface-3",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn(card, "p-5", className)}>
      <h2 className="mb-3 font-display text-[15px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-[12px] border border-risk-high-line bg-risk-high-soft px-4 py-2.5 text-sm text-risk-high">
      {children}
    </p>
  );
}

/** Diálogo modal accesible: foco inicial, Escape para cerrar y foco atrapado con Tab. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    node?.querySelector<HTMLElement>("input, textarea, select, button:not([data-close])")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "Tab" && node) {
        const items = [...node.querySelectorAll<HTMLElement>("button, input, textarea, select, a[href]")].filter(
          (item) => !item.hasAttribute("disabled"),
        );
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#120E1B]/55 p-0 sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-[20px] border border-border bg-card p-5 shadow-pop sm:rounded-[20px] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={titleId} className="font-display text-lg font-bold">
            {title}
          </h2>
          <button type="button" data-close className={cn(btn.ghost, btn.sm, "px-2")} onClick={onClose} aria-label="Cerrar">
            <X size={16} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const DATE_TIME = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** Fecha y hora en Lima, sin depender del reloj del navegador para el texto. */
export function when(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : DATE_TIME.format(date);
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

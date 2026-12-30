"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Clases base de los controles de ícono de la plataforma interna (36 px de área táctil en móvil). */
export const iconControlClass =
  "relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-md border text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:min-w-8";

const variants = {
  default: "border-line bg-surface text-ink hover:border-border-strong hover:bg-surface-2",
  primary: "border-primary bg-primary px-3 font-medium text-primary-fg hover:border-primary-hover hover:bg-primary-hover",
  active: "border-primary bg-primary-subtle text-primary-text",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Nombre accesible y tooltip. */
  label: string;
  icon: ReactNode;
  variant?: keyof typeof variants;
  /** Etiqueta visible opcional (acción principal). */
  text?: ReactNode;
  /** Número pequeño sobre el ícono. */
  badge?: number;
};

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, icon, variant = "default", text, badge, className, title, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={text ? undefined : label}
      title={title ?? label}
      className={cn(iconControlClass, variants[variant], text ? "px-3" : "", className)}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      {text && <span>{text}</span>}
      {badge !== undefined && badge > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-[var(--dorado)] px-1 text-center text-[10px] font-semibold leading-[18px] text-[#111D36] ring-2 ring-surface"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
});

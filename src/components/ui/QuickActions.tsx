import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type QuickAction = {
  id: string;
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
};

/** Acciones rápidas circulares de 36 px, con etiqueta visible (sin truncar). */
export function QuickActions({ actions, className }: { actions: QuickAction[]; className?: string }) {
  return (
    <div className={cn("lx-quick", className)}>
      {actions.map((action) => {
        const inner = (
          <>
            <span className="lx-quick-icon" aria-hidden="true">
              {action.icon}
            </span>
            {action.label}
          </>
        );
        if (action.href) {
          return (
            <Link key={action.id} href={action.href} className="lx-quick-item" title={action.label}>
              {inner}
            </Link>
          );
        }
        return (
          <button key={action.id} type="button" className="lx-quick-item" title={action.label} onClick={action.onClick}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

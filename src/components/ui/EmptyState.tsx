import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Estado vacío sobrio: título, una línea y como máximo las acciones que se pasen. */
export function EmptyState({
  title,
  children,
  actions,
  className,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("lx-empty", className)}>
      <strong>{title}</strong>
      {children ? <p>{children}</p> : null}
      {actions ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
    </div>
  );
}

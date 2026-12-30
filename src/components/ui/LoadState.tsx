import { RotateCw } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Estados de carga compartidos: mientras llega la respuesta se muestra un
 * esqueleto (nunca el estado vacío) y, si falla, el error con «Reintentar».
 */
export type LoadStatus = "loading" | "ready" | "error";

export function SkeletonCards({ count = 3, label = "Cargando…", className }: { count?: number; label?: string; className?: string }) {
  return (
    <ul role="status" aria-busy="true" aria-label={label} className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} aria-hidden className="flex min-h-48 animate-pulse flex-col rounded-[20px] border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <span className="size-12 shrink-0 rounded-full bg-surface-2" />
            <span className="flex-1 space-y-2">
              <span className="block h-3.5 w-2/3 rounded bg-surface-2" />
              <span className="block h-3 w-1/2 rounded bg-surface-2" />
            </span>
          </div>
          <span className="my-3.5 block flex-1 rounded-[14px] bg-surface-2" />
          <span className="block h-7 w-24 rounded-full bg-surface-2" />
        </li>
      ))}
    </ul>
  );
}

export function SkeletonRows({ count = 4, label = "Cargando…", className }: { count?: number; label?: string; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={cn("space-y-2", className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-hidden className="h-14 animate-pulse rounded-[14px] border border-border bg-card" />
      ))}
    </div>
  );
}

export function LoadError({ message, onRetry, className }: { message: string; onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-risk-high-line bg-risk-high-soft px-4 py-3 text-sm text-risk-high", className)}>
      <span>{message}</span>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-full border border-current px-3 py-1 text-[13px] font-medium hover:bg-card">
        <RotateCw size={14} aria-hidden />
        Reintentar
      </button>
    </div>
  );
}

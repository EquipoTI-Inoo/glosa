import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Contenedor estándar de página: mismo padding horizontal/vertical en todas las vistas. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("lx-page", className)}>{children}</div>;
}

/** Badge discreto para contenido de demostración. */
export function DemoBadge({ title = "Contenido de demostración" }: { title?: string }) {
  return (
    <span
      title={title}
      className="lx-status lx-status-medium"
    >
      Demo
    </span>
  );
}

/**
 * Encabezado uniforme de vista: título (sentence case), badge opcional,
 * una línea de descripción como máximo y acciones alineadas a la derecha.
 * Lo que no quepa en esa línea va en `help`, plegado en «Cómo funciona».
 */
export function PageHeader({
  title,
  description,
  help,
  badge,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  help?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-3", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="lx-title">{title}</h1>
          {badge}
        </div>
        {description ? <p className="lx-help mt-1 max-w-2xl">{description}</p> : null}
        {help ? (
          <details className="group mt-1.5 max-w-2xl text-[13px] text-ink-2">
            <summary className="w-fit cursor-pointer rounded-[6px] text-ink-3 marker:text-ink-3 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Cómo funciona
            </summary>
            <div className="mt-1.5 leading-relaxed">{help}</div>
          </details>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

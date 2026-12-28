import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Contenedor estándar de página: mismo padding horizontal/vertical en todas las vistas. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("min-w-0 px-4 py-5 lg:px-8 lg:py-6", className)}>{children}</div>;
}

/** Badge discreto para contenido de demostración. */
export function DemoBadge({ title = "Contenido de demostración" }: { title?: string }) {
  return (
    <span
      title={title}
      className="rounded-[8px] bg-risk-medium-soft px-2 py-0.5 text-[11.5px] font-medium text-risk-medium"
    >
      Demo
    </span>
  );
}

/**
 * Encabezado uniforme de vista: título (sentence case), badge opcional,
 * una línea de descripción como máximo y acciones alineadas a la derecha.
 */
export function PageHeader({
  title,
  description,
  badge,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-3", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-serif text-[26px] leading-tight sm:text-[28px]">{title}</h1>
          {badge}
        </div>
        {description ? <p className="mt-1 max-w-2xl text-sm text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

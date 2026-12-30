"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { iconControlClass } from "@/components/ui/IconButton";

export type ActionMenuItem = { id: string; name: string; icon?: ReactNode };

/**
 * Menú desplegable accesible: ↓/↑/Inicio/Fin para navegar, Escape, clic fuera o Tab para cerrar.
 * Se cierra al seleccionar. El panel se limita al ancho de la ventana para no recortarse en móvil.
 */
export function ActionMenu({
  label,
  menuLabel,
  icon,
  text,
  items,
  onSelect,
  align = "end",
  restoreFocus = true,
  className,
  buttonClassName,
}: {
  /** Nombre accesible y tooltip del botón. */
  label: string;
  menuLabel?: string;
  icon: ReactNode;
  /** Texto visible opcional del botón. */
  text?: string;
  items: ActionMenuItem[];
  onSelect: (id: string) => void;
  align?: "start" | "end";
  /** Devolver el foco al botón tras seleccionar (desactivar si la acción mueve el foco, p. ej. al editor). */
  restoreFocus?: boolean;
  className?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function onMenuKey(event: React.KeyboardEvent) {
    const list = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      list[(index + delta + list.length) % list.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      list[event.key === "Home" ? 0 : list.length - 1]?.focus();
    } else if (event.key === "Tab") {
      close(false);
    }
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={text ? undefined : label}
        title={label}
        className={cn(
          iconControlClass,
          "border-line bg-surface text-ink hover:bg-surface-2",
          text ? "px-2.5" : "px-1.5",
          open && "bg-surface-2",
          buttonClassName,
        )}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
          if (event.key === "Escape" && open) {
            event.preventDefault();
            close();
          }
        }}
      >
        <span aria-hidden="true" className="inline-flex [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        {text && <span>{text}</span>}
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={menuLabel ?? label}
          onKeyDown={onMenuKey}
          className={cn(
            "absolute top-full z-40 mt-1 w-max min-w-[180px] max-w-[min(300px,calc(100vw-2rem))] rounded-[12px] border border-line bg-surface p-1 shadow-lg",
            align === "end" ? "left-0 sm:left-auto sm:right-0" : "left-0",
          )}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="flex min-h-9 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-surface-2 focus:bg-surface-2"
              onClick={() => {
                onSelect(item.id);
                close(restoreFocus);
              }}
            >
              {item.icon && <span aria-hidden="true" className="inline-flex text-ink-2 [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>}
              {item.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, EllipsisVertical, Maximize, PanelLeft, PanelRight, PictureInPicture2 } from "lucide-react";
import { returnPath, type AlexiaLayout } from "@/lib/alexia/layout";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

const RETURN_KEY = "lexia.alexia.return";

const OPTIONS = [
  { id: "izquierda", label: "Barra lateral izquierda", icon: PanelLeft },
  { id: "derecha", label: "Barra lateral derecha", icon: PanelRight },
  { id: "flotante", label: "Flotante", icon: PictureInPicture2 },
  { id: "completa", label: "Pantalla completa", icon: Maximize },
] as const;

/** Menú «Diseño»: mueve el chat de Alexia entre lateral, flotante y pantalla completa. */
export function AlexiaLayoutMenu({
  trigger = "layout",
  side = "bottom",
  className,
}: {
  trigger?: "layout" | "dots";
  side?: "top" | "bottom";
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { alexiaLayout, setAlexiaLayout, setAlexiaOpen } = useWorkspace();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const full = pathname.startsWith("/chat");
  const current = full ? "completa" : alexiaLayout;

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function choose(id: AlexiaLayout | "completa") {
    setOpen(false);
    if (id === "completa") {
      if (full) return;
      sessionStorage.setItem(RETURN_KEY, pathname);
      router.push("/chat");
      return;
    }
    setAlexiaLayout(id);
    setAlexiaOpen(true);
    if (full) router.push(returnPath(sessionStorage.getItem(RETURN_KEY)));
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) return;
    const items = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const Trigger = trigger === "dots" ? EllipsisVertical : alexiaLayout === "derecha" ? PanelRight : PanelLeft;
  return (
    <div ref={rootRef} className={cn("relative", className)} onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className={cn("alexia-icon-btn", open && "bg-surface-2")}
        aria-label="Diseño del chat"
        title="Diseño"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Trigger size={16} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Diseño del chat"
          className={cn(
            "absolute right-0 z-20 w-[232px] rounded-[12px] border border-border bg-card p-1.5 text-ink shadow-[var(--elev-pop)]",
            side === "top" ? "bottom-full mb-2" : "top-full mt-1",
          )}
        >
          {OPTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={current === id}
              tabIndex={-1}
              className="flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[14px] hover:bg-surface-2 focus-visible:bg-surface-2"
              onClick={() => choose(id)}
            >
              <Icon size={16} className="shrink-0 text-ink-2" />
              <span className="flex-1">{label}</span>
              {current === id && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

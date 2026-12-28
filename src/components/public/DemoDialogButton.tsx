"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { DemoRequestDialog } from "@/components/landing/DemoRequestDialog";

/**
 * Enlace a /demo que, con JavaScript, abre el diálogo de solicitud sin salir
 * de la página (Ctrl/Cmd + clic sigue abriendo /demo).
 */
export function DemoDialogButton({ children, className }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setOpen(true);
  }
  return (
    <>
      <a href="/demo" onClick={onClick} className={className} aria-haspopup="dialog">
        {children}
      </a>
      <DemoRequestDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { DemoRequestForm } from "@/components/public/DemoRequestForm";

/**
 * Diálogo de solicitud de demostración. Envía a POST /api/demo (mismo formulario
 * que la página /demo) y guarda una copia local como respaldo.
 */
export function DemoRequestDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([tabindex="-1"]), select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/60 px-4 py-6" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-titulo"
        className="relative w-full max-w-xl rounded-[20px] border border-[#E3E8EF] bg-[#F7F9FC] p-5 text-[#111D36] shadow-xl sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="demo-titulo" className="font-display text-xl font-semibold">Solicitar demostración</h2>
            <p className="mt-1 text-sm text-[#434B5B]">Cuéntanos sobre tu estudio y coordinamos una demostración de LexIA.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar formulario de demostración" className="rounded-md p-2 hover:bg-[#E8EDF5]">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">
          <DemoRequestForm source="dialog" autoFocus onDone={onClose} />
        </div>
      </div>
    </div>
  );
}

"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { compactErrors, emailError, hasErrors, minLength, requiredText, type FieldErrors } from "@/lib/forms/validate";

type DemoFields = "name" | "firm" | "email" | "message";

export function DemoRequestDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [values, setValues] = useState({ name: "", firm: "", email: "", message: "" });
  const [errors, setErrors] = useState<FieldErrors<DemoFields>>({});
  const [sent, setSent] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    firstRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function close() {
    setSent(false);
    setErrors({});
    onClose();
  }

  function validate() {
    return compactErrors<DemoFields>({
      name: requiredText(values.name, "Ingresa tu nombre.") ?? minLength(values.name, 2),
      firm: requiredText(values.firm, "Ingresa el nombre del estudio o la gerencia legal."),
      email: emailError(values.email, true),
      message: requiredText(values.message, "Cuéntanos brevemente qué necesitas.") ?? minLength(values.message, 10),
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    try {
      const key = "lexia.demo.requests";
      const previous = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown[];
      localStorage.setItem(
        key,
        JSON.stringify([
          ...(Array.isArray(previous) ? previous : []),
          { ...values, createdAt: new Date().toISOString() },
        ].slice(-20)),
      );
    } catch {
      /* el almacenamiento local es opcional */
    }
    setSent(true);
  }

  const field = "mt-1 w-full rounded-[10px] border bg-white px-3 py-2 text-sm text-[#1B1626] outline-none focus:border-[#6D3BE6]";

  function inputClass(name: DemoFields) {
    return field + (errors[name] ? " border-[#B42318]" : " border-[#E4DCD3]");
  }

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/55 px-4 py-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-titulo"
        className="w-full max-w-lg rounded-[18px] border border-[#E4DCD3] bg-[#FBF8F4] p-5 text-[#1B1626] shadow-xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="demo-titulo" className="font-display text-xl font-bold">Solicitar demostración</h2>
            <p className="mt-1 text-sm text-[#4A4356]">Cuéntanos sobre tu estudio y coordinamos una demostración de LexIA.</p>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar formulario de demostración" className="rounded-md p-2 hover:bg-[#F1ECF4]">
            <X size={16} />
          </button>
        </div>

        {sent ? (
          <div className="mt-5" role="status">
            <p className="rounded-[12px] border border-[#CDE8D8] bg-[#EAF7EF] px-3 py-3 text-sm leading-6 text-[#1E6B3A]">
              Gracias, {values.name.trim()}. Registramos tu solicitud de demostración para {values.firm.trim()}.
              Te contactaremos al correo {values.email.trim()}.
            </p>
            <p className="mt-3 text-xs leading-5 text-[#4A4356]">
              Los datos se usan solo para responder esta solicitud, conforme a la{" "}
              <Link href="/privacidad" className="underline">política de privacidad</Link>.
            </p>
            <div className="mt-5 flex justify-end">
              <button type="button" className="rounded-md bg-[#6D3BE6] px-4 py-2 text-sm font-medium text-white" onClick={close}>
                Entendido
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-4 space-y-3" noValidate onSubmit={onSubmit}>
            <div>
              <label htmlFor="demo-name" className="text-xs font-medium">Nombre *</label>
              <input
                ref={firstRef}
                id="demo-name"
                value={values.name}
                onChange={(event) => setValues({ ...values, name: event.target.value })}
                autoComplete="name"
                aria-invalid={Boolean(errors.name) || undefined}
                aria-describedby={errors.name ? "demo-name-error" : undefined}
                className={inputClass("name")}
              />
              {errors.name && <p id="demo-name-error" className="mt-1 text-xs text-[#B42318]">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="demo-firm" className="text-xs font-medium">Estudio o gerencia legal *</label>
              <input
                id="demo-firm"
                value={values.firm}
                onChange={(event) => setValues({ ...values, firm: event.target.value })}
                autoComplete="organization"
                aria-invalid={Boolean(errors.firm) || undefined}
                aria-describedby={errors.firm ? "demo-firm-error" : undefined}
                className={inputClass("firm")}
              />
              {errors.firm && <p id="demo-firm-error" className="mt-1 text-xs text-[#B42318]">{errors.firm}</p>}
            </div>
            <div>
              <label htmlFor="demo-email" className="text-xs font-medium">Correo *</label>
              <input
                id="demo-email"
                type="email"
                value={values.email}
                onChange={(event) => setValues({ ...values, email: event.target.value })}
                autoComplete="email"
                aria-invalid={Boolean(errors.email) || undefined}
                aria-describedby={errors.email ? "demo-email-error" : undefined}
                className={inputClass("email")}
              />
              {errors.email && <p id="demo-email-error" className="mt-1 text-xs text-[#B42318]">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="demo-message" className="text-xs font-medium">Mensaje *</label>
              <textarea
                id="demo-message"
                rows={4}
                value={values.message}
                onChange={(event) => setValues({ ...values, message: event.target.value })}
                placeholder="Qué documentos o expedientes quieres revisar con LexIA"
                aria-invalid={Boolean(errors.message) || undefined}
                aria-describedby={errors.message ? "demo-message-error" : undefined}
                className={inputClass("message")}
              />
              {errors.message && <p id="demo-message-error" className="mt-1 text-xs text-[#B42318]">{errors.message}</p>}
            </div>
            <p className="text-xs leading-5 text-[#4A4356]">
              Al enviar aceptas el tratamiento de estos datos para atender tu solicitud. Consulta la{" "}
              <Link href="/privacidad" className="underline">política de privacidad</Link>.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button type="button" className="rounded-md border border-[#E4DCD3] px-3 py-2 text-sm" onClick={close}>
                Cancelar
              </button>
              <button type="submit" className="rounded-md bg-[#6D3BE6] px-4 py-2 text-sm font-medium text-white">
                Enviar solicitud
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

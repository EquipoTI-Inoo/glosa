"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { hasErrors, type FieldErrors } from "@/lib/forms/validate";
import { DEMO_LIMITS, TEAM_SIZES, validateDemoInput, type DemoField } from "@/lib/demo/validate";
import { cn } from "@/lib/cn";

type Values = Record<DemoField, string>;
const EMPTY: Values = { name: "", firm: "", email: "", message: "", phone: "", teamSize: "" };
const BACKUP_KEY = "lexia.demo.requests";

/** Respaldo local por si la red falla (no sustituye al envío al servidor). */
function backupLocally(values: Values, status: string) {
  try {
    const previous = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "[]") as unknown[];
    localStorage.setItem(
      BACKUP_KEY,
      JSON.stringify([...(Array.isArray(previous) ? previous : []), { ...values, status, createdAt: new Date().toISOString() }].slice(-20)),
    );
  } catch {
    /* almacenamiento local opcional */
  }
}

export function DemoRequestForm({
  source = "demo-page",
  autoFocus = false,
  onDone,
  tone = "light",
}: {
  source?: "demo-page" | "dialog" | "blog" | "web";
  autoFocus?: boolean;
  onDone?: () => void;
  tone?: "light" | "card";
}) {
  const uid = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FieldErrors<DemoField>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [serverError, setServerError] = useState("");
  const [sentName, setSentName] = useState({ name: "", firm: "", email: "" });
  const formRef = useRef<HTMLFormElement>(null);

  const id = (f: string) => `${uid}-${f}`;
  const set = (f: DemoField) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f]: e.target.value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");
    const next = validateDemoInput(values);
    setErrors(next);
    if (hasErrors(next)) {
      const first = Object.keys(next)[0];
      formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id(first))}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, source, website }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; fields?: FieldErrors<DemoField> };
      if (!response.ok) {
        if (data.fields) setErrors(data.fields);
        setServerError(data.error ?? "No pudimos enviar tu solicitud. Inténtalo de nuevo.");
        backupLocally(values, `error-${response.status}`);
        setStatus("idle");
        return;
      }
      try {
        localStorage.removeItem(BACKUP_KEY);
      } catch {
        /* opcional */
      }
      setSentName({ name: values.name, firm: values.firm, email: values.email });
      setValues(EMPTY);
      setStatus("sent");
    } catch {
      backupLocally(values, "sin-conexion");
      setServerError("No hay conexión con el servidor. Guardamos una copia en este navegador; inténtalo de nuevo en unos minutos.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-[16px] border border-[#CDE8D8] bg-[#EAF7EF] p-5 text-[#1E6B3A]">
        <p className="flex items-center gap-2 font-display text-[17px] font-semibold">
          <CheckCircle2 size={20} aria-hidden="true" /> Solicitud recibida
        </p>
        <p className="mt-2 text-[14.5px] leading-[1.65]">
          Gracias, {sentName.name}. Registramos tu solicitud de demostración para {sentName.firm}. Te contactaremos al correo {sentName.email}.
        </p>
        <p className="mt-3 text-[13px] leading-[1.6] text-[#2F5C49]">
          Usamos estos datos solo para responder tu solicitud, conforme a la{" "}
          <Link href="/privacidad" className="underline">política de privacidad</Link>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {onDone ? (
            <button type="button" onClick={onDone} className="rounded-[10px] bg-[#1E6B3A] px-4 py-2 text-[14px] font-semibold text-white">
              Entendido
            </button>
          ) : (
            <button type="button" onClick={() => setStatus("idle")} className="rounded-[10px] border border-[#1E6B3A]/30 px-4 py-2 text-[14px] font-semibold">
              Enviar otra solicitud
            </button>
          )}
        </div>
      </div>
    );
  }

  const field =
    "mt-1.5 w-full rounded-[12px] border bg-white px-3.5 py-2.5 text-[15px] text-[#111D36] outline-none transition placeholder:text-[#808899] focus:border-[#1B2F5B] focus:ring-2 focus:ring-[#1B2F5B]/20";
  const cls = (f: DemoField) => cn(field, errors[f] ? "border-[#B42318]" : "border-[#CBD3DF]");
  const label = cn("text-[13.5px] font-semibold", tone === "card" ? "pub-ink" : "text-[#111D36]");
  const err = (f: DemoField) =>
    errors[f] ? (
      <p id={`${id(f)}-error`} className="mt-1 text-[12.5px] text-[#B42318]">
        {errors[f]}
      </p>
    ) : null;
  const aria = (f: DemoField) => ({
    "aria-invalid": Boolean(errors[f]) || undefined,
    "aria-describedby": errors[f] ? `${id(f)}-error` : undefined,
  });

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4" aria-describedby={serverError ? `${uid}-server` : undefined}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("name")} className={label}>Nombre *</label>
          <input id={id("name")} autoFocus={autoFocus} value={values.name} onChange={set("name")} autoComplete="name" maxLength={DEMO_LIMITS.name} className={cls("name")} {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor={id("firm")} className={label}>Estudio o gerencia legal *</label>
          <input id={id("firm")} value={values.firm} onChange={set("firm")} autoComplete="organization" maxLength={DEMO_LIMITS.firm} className={cls("firm")} {...aria("firm")} />
          {err("firm")}
        </div>
        <div>
          <label htmlFor={id("email")} className={label}>Correo *</label>
          <input id={id("email")} type="email" inputMode="email" value={values.email} onChange={set("email")} autoComplete="email" maxLength={DEMO_LIMITS.email} placeholder="nombre@estudio.pe" className={cls("email")} {...aria("email")} />
          {err("email")}
        </div>
        <div>
          <label htmlFor={id("phone")} className={label}>Teléfono <span className="font-normal opacity-70">(opcional)</span></label>
          <input id={id("phone")} type="tel" inputMode="tel" value={values.phone} onChange={set("phone")} autoComplete="tel" maxLength={DEMO_LIMITS.phone} className={cls("phone")} {...aria("phone")} />
          {err("phone")}
        </div>
      </div>
      <div>
        <label htmlFor={id("teamSize")} className={label}>Tamaño del equipo legal <span className="font-normal opacity-70">(opcional)</span></label>
        <select id={id("teamSize")} value={values.teamSize} onChange={set("teamSize")} className={cls("teamSize")} {...aria("teamSize")}>
          <option value="">Selecciona una opción</option>
          {TEAM_SIZES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {err("teamSize")}
      </div>
      <div>
        <label htmlFor={id("message")} className={label}>¿Qué quieres revisar con LexIA? *</label>
        <textarea
          id={id("message")}
          rows={4}
          value={values.message}
          onChange={set("message")}
          maxLength={DEMO_LIMITS.message}
          placeholder="Por ejemplo: revisión de contratos de arrendamiento y control de plazos procesales."
          className={cls("message")}
          {...aria("message")}
        />
        {err("message")}
      </div>
      {/* Honeypot: oculto para personas, visible para bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={id("website")}>Sitio web</label>
        <input id={id("website")} name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {serverError && (
        <p id={`${uid}-server`} role="alert" className="rounded-[12px] border border-[#F1BCC4] bg-[#FCECEE] px-3.5 py-2.5 text-[14px] text-[#B42336]">
          {serverError}
        </p>
      )}
      <p className={cn("text-[12.5px] leading-[1.6]", tone === "card" ? "pub-ink-3" : "text-[#434B5B]")}>
        Al enviar aceptas el tratamiento de estos datos para atender tu solicitud. Consulta la{" "}
        <Link href="/privacidad" className="underline">política de privacidad</Link>.
      </p>
      <button type="submit" disabled={status === "sending"} className="v6-btn-violet w-full disabled:opacity-70 sm:w-auto">
        {status === "sending" ? (
          <>
            <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Enviando…
          </>
        ) : (
          "Enviar solicitud"
        )}
      </button>
    </form>
  );
}

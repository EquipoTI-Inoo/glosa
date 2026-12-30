"use client";

import { FormEvent, useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import {
  AtSign,
  Copy,
  Download,
  Puzzle,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Stamp,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { TourSettings } from "@/components/tour/TourSettings";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { Session } from "@/lib/auth/session";
import { emailError } from "@/lib/forms/validate";
import manifest from "../../../chrome-extension/manifest.json";

type Profile = {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
  role: string;
  roleLabel: string;
  firm: string;
  twoFactor: { enabled: boolean; enabledAt: string | null; recoveryCodesRemaining: number };
};

type Feedback = { kind: "error" | "ok"; text: string } | null;

const input =
  "mt-1 h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-[#1B2F5B] focus-visible:ring-2 focus-visible:ring-[#1B2F5B]/25 aria-[invalid=true]:border-alto";
const primaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60";
const secondaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-muted disabled:opacity-60";

async function postJson<T>(url: string, body: unknown, method = "POST") {
  try {
    const response = await fetch(url, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as T & { error?: string; message?: string };
    return { ok: response.ok, data };
  } catch {
    return { ok: false, data: { error: "No hay conexión con el servidor." } as T & { error?: string; message?: string } };
  }
}

function Message({ feedback, id }: { feedback: Feedback; id?: string }) {
  if (!feedback) return null;
  return feedback.kind === "error" ? (
    <p id={id} role="alert" className="text-sm text-alto">
      {feedback.text}
    </p>
  ) : (
    <p id={id} role="status" className="text-sm text-bajo">
      {feedback.text}
    </p>
  );
}

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-[14px] border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#0A1428] text-[#DCCFA6]"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="font-display text-[16px] font-bold text-ink">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-[13px] text-ink-2">{description}</p> : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  autoComplete = "current-password",
  inputRef,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${input} pr-10`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          className="absolute right-1.5 top-[calc(50%+2px)] -translate-y-1/2 rounded p-1.5 text-ink-2 hover:text-ink"
        >
          {show ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

// ─── Datos personales ──────────────────────────────────────────────────────

function PersonalSection({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile, s: Session) => void }) {
  const [name, setName] = useState(profile.name);
  const [jobTitle, setJobTitle] = useState(profile.jobTitle ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const nameId = useId();
  const jobId = useId();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback({ kind: "error", text: "Ingresa tu nombre completo." });
      return;
    }
    setBusy(true);
    const { ok, data } = await postJson<{ profile?: Profile; session?: Session }>(
      "/api/profile",
      { name: name.trim(), jobTitle: jobTitle.trim() },
      "PATCH",
    );
    setBusy(false);
    if (!ok || !data.profile || !data.session) {
      setFeedback({ kind: "error", text: data.error || "No se pudo guardar el perfil." });
      return;
    }
    onSaved(data.profile, data.session);
    setFeedback({ kind: "ok", text: data.message || "Datos personales guardados." });
  }

  const dirty = name.trim() !== profile.name || jobTitle.trim() !== (profile.jobTitle ?? "");

  return (
    <Section icon={<UserRound size={17} />} title="Datos personales">
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={nameId} className="block text-[13px] font-medium text-ink">
            Nombre completo
          </label>
          <input
            id={nameId}
            value={name}
            maxLength={120}
            autoComplete="name"
            onChange={(event) => setName(event.target.value)}
            aria-invalid={feedback?.kind === "error" || undefined}
            className={input}
          />
        </div>
        <div>
          <label htmlFor={jobId} className="block text-[13px] font-medium text-ink">
            Cargo
          </label>
          <input
            id={jobId}
            value={jobTitle}
            maxLength={120}
            autoComplete="organization-title"
            placeholder="Por ejemplo: Asociada senior"
            onChange={(event) => setJobTitle(event.target.value)}
            className={input}
          />
        </div>
        <dl className="grid gap-4 text-sm sm:col-span-2 sm:grid-cols-3">
          <div>
            <dt className="text-[13px] font-medium text-ink">Correo</dt>
            <dd className="mt-1 truncate text-ink-2">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-medium text-ink">Rol</dt>
            <dd className="mt-1 text-ink-2">
              {profile.roleLabel} <span className="text-ink-3">· lo asigna un administrador</span>
            </dd>
          </div>
          <div>
            <dt className="text-[13px] font-medium text-ink">Estudio</dt>
            <dd className="mt-1 truncate text-ink-2">{profile.firm}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className={primaryBtn} disabled={busy || !dirty}>
            {busy ? "Guardando…" : "Guardar cambios"}
          </button>
          <Message feedback={feedback} />
        </div>
      </form>
    </Section>
  );
}

// ─── Correo ────────────────────────────────────────────────────────────────

function EmailSection({ profile, onSaved }: { profile: Profile; onSaved: (p: Profile, s: Session) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const emailId = useId();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    const invalid = emailError(email, true);
    if (invalid) return setFeedback({ kind: "error", text: invalid });
    if (!password) return setFeedback({ kind: "error", text: "Ingresa tu contraseña actual." });
    setBusy(true);
    const { ok, data } = await postJson<{ profile?: Profile; session?: Session }>("/api/profile/email", {
      newEmail: email.trim(),
      currentPassword: password,
    });
    setBusy(false);
    setPassword("");
    if (!ok || !data.profile || !data.session) {
      setFeedback({ kind: "error", text: data.error || "No se pudo cambiar el correo." });
      return;
    }
    setEmail("");
    onSaved(data.profile, data.session);
    setFeedback({ kind: "ok", text: data.message || "Correo actualizado." });
  }

  return (
    <Section
      icon={<AtSign size={17} />}
      title="Correo"
      description={
        <>
          Actual: <span className="font-medium text-ink">{profile.email}</span>. Será tu usuario para iniciar sesión.
        </>
      }
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={emailId} className="block text-[13px] font-medium text-ink">
            Nuevo correo
          </label>
          <input
            id={emailId}
            type="email"
            value={email}
            maxLength={254}
            autoComplete="email"
            placeholder="nombre@estudio.pe"
            onChange={(event) => setEmail(event.target.value)}
            className={input}
          />
        </div>
        <PasswordField label="Contraseña actual" value={password} onChange={setPassword} />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className={primaryBtn} disabled={busy}>
            {busy ? "Cambiando…" : "Cambiar correo"}
          </button>
          <Message feedback={feedback} />
        </div>
      </form>
    </Section>
  );
}

// ─── Contraseña (reutiliza el diálogo existente) ───────────────────────────

function PasswordSection() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <Section
      icon={<KeyRound size={17} />}
      title="Contraseña"
      description="Te pediremos la actual. Al cambiarla se cierran tus demás sesiones y los tokens de la extensión."
    >
      <button type="button" className={secondaryBtn} onClick={() => setOpen(true)}>
        <KeyRound size={15} aria-hidden="true" />
        Cambiar contraseña
      </button>
      <ChangePasswordDialog open={open} onClose={close} />
    </Section>
  );
}

// ─── Verificación en dos pasos ─────────────────────────────────────────────

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const text = codes.join("\n");

  function download() {
    const blob = new Blob(
      [`Códigos de recuperación de LexIA\nCada código sirve una sola vez.\n\n${text}\n`],
      { type: "text/plain;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lexia-codigos-recuperacion.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-[12px] border border-[#C2A15A]/50 bg-surface p-4 text-[#111D36] dark:bg-[#1B2F5B]/30 dark:text-ink">
      <h3 ref={headingRef} tabIndex={-1} className="font-display text-[15px] font-bold outline-none">
        Guarda tus códigos de recuperación
      </h3>
      <p className="mt-1 text-[13px] text-ink-2">
        Se muestran solo esta vez. Cada uno sirve una sola vez si pierdes el teléfono.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[14px] sm:grid-cols-3" aria-label="Códigos de recuperación">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={secondaryBtn}
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        >
          <Copy size={15} aria-hidden="true" />
          Copiar
        </button>
        <button type="button" className={secondaryBtn} onClick={download}>
          <Download size={15} aria-hidden="true" />
          Descargar .txt
        </button>
        <button type="button" className={primaryBtn} onClick={onDone}>
          Ya los guardé
        </button>
        {copied && (
          <span role="status" className="text-sm text-bajo">
            Copiados al portapapeles.
          </span>
        )}
      </div>
    </div>
  );
}

type TwoFactorStage =
  | { step: "idle" }
  | { step: "password" }
  | { step: "scan"; qrDataUrl: string; manualKey: string }
  | { step: "codes"; codes: string[] }
  | { step: "disable" }
  | { step: "regenerate" };

function TwoFactorSection({ profile, onChanged }: { profile: Profile; onChanged: () => Promise<void> }) {
  const enabled = profile.twoFactor.enabled;
  const [stage, setStage] = useState<TwoFactorStage>({ step: "idle" });
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const codeId = useId();
  const msgId = useId();

  function go(next: TwoFactorStage) {
    setStage(next);
    setPassword("");
    setCode("");
    setFeedback(null);
    window.setTimeout(() => firstField.current?.focus(), 0);
  }

  async function startSetup(event: FormEvent) {
    event.preventDefault();
    if (!password) return setFeedback({ kind: "error", text: "Ingresa tu contraseña actual." });
    setBusy(true);
    const { ok, data } = await postJson<{ qrDataUrl?: string; manualKey?: string }>("/api/profile/two-factor/setup", {
      currentPassword: password,
    });
    setBusy(false);
    setPassword("");
    if (!ok || !data.qrDataUrl || !data.manualKey) {
      return setFeedback({ kind: "error", text: data.error || "No se pudo iniciar la configuración." });
    }
    go({ step: "scan", qrDataUrl: data.qrDataUrl, manualKey: data.manualKey });
  }

  async function confirmSetup(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.replace(/\s/g, ""))) {
      return setFeedback({ kind: "error", text: "Ingresa el código de 6 dígitos que muestra la app." });
    }
    setBusy(true);
    const { ok, data } = await postJson<{ recoveryCodes?: string[] }>("/api/profile/two-factor/enable", {
      code: code.replace(/\s/g, ""),
    });
    setBusy(false);
    if (!ok || !data.recoveryCodes) {
      setCode("");
      return setFeedback({ kind: "error", text: data.error || "No se pudo activar la verificación." });
    }
    setStage({ step: "codes", codes: data.recoveryCodes });
    setFeedback({ kind: "ok", text: data.message || "Verificación en dos pasos activada." });
    await onChanged();
  }

  async function disable(event: FormEvent) {
    event.preventDefault();
    if (!password || !code.trim()) {
      return setFeedback({ kind: "error", text: "Ingresa tu contraseña y un código de la app o de recuperación." });
    }
    setBusy(true);
    const { ok, data } = await postJson("/api/profile/two-factor/disable", { currentPassword: password, code: code.trim() });
    setBusy(false);
    setPassword("");
    setCode("");
    if (!ok) return setFeedback({ kind: "error", text: data.error || "No se pudo desactivar." });
    setStage({ step: "idle" });
    setFeedback({ kind: "ok", text: data.message || "Verificación en dos pasos desactivada." });
    await onChanged();
  }

  async function regenerate(event: FormEvent) {
    event.preventDefault();
    if (!password) return setFeedback({ kind: "error", text: "Ingresa tu contraseña actual." });
    setBusy(true);
    const { ok, data } = await postJson<{ recoveryCodes?: string[] }>("/api/profile/two-factor/recovery-codes", {
      currentPassword: password,
    });
    setBusy(false);
    setPassword("");
    if (!ok || !data.recoveryCodes) {
      return setFeedback({ kind: "error", text: data.error || "No se pudieron generar los códigos." });
    }
    setStage({ step: "codes", codes: data.recoveryCodes });
    setFeedback({ kind: "ok", text: data.message || "Códigos nuevos generados." });
    await onChanged();
  }

  const status = enabled ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-risk-low-soft px-2.5 py-0.5 text-[12px] font-medium text-risk-low">
      <ShieldCheck size={13} aria-hidden="true" />
      Activa
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-medium text-ink-2">
      <ShieldOff size={13} aria-hidden="true" />
      Desactivada
    </span>
  );

  const cancel = (
    <button type="button" className={secondaryBtn} onClick={() => go({ step: "idle" })} disabled={busy}>
      Cancelar
    </button>
  );

  return (
    <Section
      icon={<ShieldCheck size={17} />}
      title="Verificación en dos pasos"
      description="Además de la contraseña, pide un código de tu app de autenticación (Google Authenticator, Authy, 1Password…)."
    >
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {status}
        {enabled && (
          <span className="text-ink-2">
            Códigos de recuperación disponibles: <strong className="text-ink">{profile.twoFactor.recoveryCodesRemaining}</strong>
          </span>
        )}
      </div>

      <div className="mt-4 space-y-4">
        {stage.step === "idle" && (
          <div className="flex flex-wrap gap-2">
            {enabled ? (
              <>
                <button type="button" className={secondaryBtn} onClick={() => go({ step: "regenerate" })}>
                  <RefreshCw size={15} aria-hidden="true" />
                  Regenerar códigos de recuperación
                </button>
                <button type="button" className={secondaryBtn} onClick={() => go({ step: "disable" })}>
                  <ShieldOff size={15} aria-hidden="true" />
                  Desactivar
                </button>
              </>
            ) : (
              <button type="button" className={primaryBtn} onClick={() => go({ step: "password" })}>
                <ShieldCheck size={15} aria-hidden="true" />
                Activar verificación en dos pasos
              </button>
            )}
          </div>
        )}

        {stage.step === "password" && (
          <form noValidate onSubmit={(event) => void startSetup(event)} className="grid max-w-md gap-3">
            <PasswordField label="Contraseña actual" value={password} onChange={setPassword} inputRef={firstField} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={primaryBtn} disabled={busy}>
                {busy ? "Verificando…" : "Continuar"}
              </button>
              {cancel}
            </div>
          </form>
        )}

        {stage.step === "scan" && (
          <form noValidate onSubmit={(event) => void confirmSetup(event)} className="grid gap-5 md:grid-cols-[auto_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el servidor */}
            <img
              src={stage.qrDataUrl}
              width={200}
              height={200}
              alt="Código QR para añadir LexIA a tu app de autenticación"
              className="h-[200px] w-[200px] rounded-[12px] border border-border bg-white p-2"
            />
            <div className="min-w-0 space-y-3">
              <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-2">
                <li>Abre tu app de autenticación y elige añadir una cuenta.</li>
                <li>Escanea el código QR o escribe la clave manual.</li>
                <li>Ingresa el código de 6 dígitos que aparece en la app.</li>
              </ol>
              <div>
                <p className="text-[13px] font-medium text-ink">Clave manual</p>
                <p className="mt-1 break-all rounded-[8px] bg-muted px-3 py-2 font-mono text-[13px] tracking-wider text-ink">
                  {stage.manualKey}
                </p>
              </div>
              <div className="max-w-[220px]">
                <label htmlFor={codeId} className="block text-[13px] font-medium text-ink">
                  Código de 6 dígitos
                </label>
                <input
                  id={codeId}
                  ref={firstField}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={7}
                  placeholder="123456"
                  aria-invalid={feedback?.kind === "error" || undefined}
                  aria-describedby={feedback ? msgId : undefined}
                  className={`${input} font-mono tracking-[0.25em]`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={primaryBtn} disabled={busy}>
                  {busy ? "Activando…" : "Activar"}
                </button>
                {cancel}
              </div>
            </div>
          </form>
        )}

        {stage.step === "codes" && <RecoveryCodes codes={stage.codes} onDone={() => go({ step: "idle" })} />}

        {stage.step === "disable" && (
          <form noValidate onSubmit={(event) => void disable(event)} className="grid max-w-xl gap-3 sm:grid-cols-2">
            <PasswordField label="Contraseña actual" value={password} onChange={setPassword} inputRef={firstField} />
            <div>
              <label htmlFor={codeId} className="block text-[13px] font-medium text-ink">
                Código de la app o de recuperación
              </label>
              <input
                id={codeId}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code"
                spellCheck={false}
                maxLength={32}
                className={`${input} font-mono`}
              />
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className={primaryBtn} disabled={busy}>
                {busy ? "Desactivando…" : "Desactivar"}
              </button>
              {cancel}
            </div>
          </form>
        )}

        {stage.step === "regenerate" && (
          <form noValidate onSubmit={(event) => void regenerate(event)} className="grid max-w-md gap-3">
            <p className="text-[13px] text-ink-2">Los códigos anteriores dejarán de funcionar.</p>
            <PasswordField label="Contraseña actual" value={password} onChange={setPassword} inputRef={firstField} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={primaryBtn} disabled={busy}>
                {busy ? "Generando…" : "Generar códigos nuevos"}
              </button>
              {cancel}
            </div>
          </form>
        )}

        <Message feedback={feedback} id={msgId} />
      </div>
    </Section>
  );
}

// ─── Ajustes: extensión de Chrome ─────────────────────────────────────────

function SettingsSection() {
  return (
    <div className="space-y-5 pt-2">
      <h2 className="font-display text-[18px] font-bold text-ink">Ajustes</h2>
      <TourSettings />
      <Section
        icon={<Stamp size={17} />}
        title="Identidad y plantillas"
        description="Logo y datos de membrete del estudio, logos de clientes, hojas membretadas y plantillas para tus oficios y escritos."
      >
        <Link href="/identidad" className={primaryBtn}>
          <Stamp size={15} aria-hidden="true" />
          Abrir identidad y plantillas
        </Link>
      </Section>
      <Section
        icon={<Puzzle size={17} />}
        title="Extensión de Google Chrome"
        description={`Versión ${manifest.version} · Toma notas de tus reuniones en Meet y Zoom, funciona como mini chat con Alexia y te da recordatorios y agenda.`}
      >
        <a
          href="/api/extension/download"
          download="lexia-chrome-extension.zip"
          className={primaryBtn}
        >
          <Download size={15} aria-hidden="true" />
          Descargar extensión
        </a>
        <div className="mt-5">
          <h3 className="text-[13px] font-medium text-ink">Cómo instalarla</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] text-ink-2">
            <li>Descarga el archivo y descomprímelo: obtendrás la carpeta <span className="font-mono">lexia-chrome-extension</span>.</li>
            <li>
              En Chrome, abre <span className="font-mono">chrome://extensions</span>.
            </li>
            <li>
              Activa <strong className="font-medium text-ink">Modo desarrollador</strong> (arriba a la derecha).
            </li>
            <li>
              Pulsa <strong className="font-medium text-ink">Cargar descomprimida</strong> y elige la carpeta descomprimida.
            </li>
            <li>
              Para conectarla con tu cuenta, genera un token en <span className="font-medium text-ink">Notas y reuniones → Conectar extensión de Chrome</span> y pégalo en el panel de la extensión.
            </li>
          </ol>
        </div>
      </Section>
    </div>
  );
}

// ─── Página ────────────────────────────────────────────────────────────────

export function ProfileView() {
  const { login } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/profile", { credentials: "include", cache: "no-store" });
      const data = (await response.json().catch(() => ({}))) as { profile?: Profile; error?: string };
      if (!response.ok || !data.profile) {
        setError(data.error || "No se pudo cargar tu perfil.");
        return;
      }
      setProfile(data.profile);
      setError(null);
    } catch {
      setError("No hay conexión con el servidor.");
    }
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(handle);
  }, [load]);

  const onSaved = useCallback(
    (next: Profile, session: Session) => {
      setProfile(next);
      login(session);
    },
    [login],
  );

  return (
    <Page className="mx-auto w-full max-w-4xl">
      <PageHeader title="Mi perfil" description="Tus datos, tu acceso y la seguridad de tu cuenta." />
      {error && (
        <p role="alert" className="mt-4 text-sm text-alto">
          {error}
        </p>
      )}
      {!profile && !error && (
        <p role="status" className="mt-6 text-sm text-ink-2">
          Cargando tu perfil…
        </p>
      )}
      {profile && (
        <div className="mt-6 space-y-5">
          <PersonalSection key={profile.id} profile={profile} onSaved={onSaved} />
          <EmailSection profile={profile} onSaved={onSaved} />
          <PasswordSection />
          <TwoFactorSection profile={profile} onChanged={load} />
          <SettingsSection />
        </div>
      )}
    </Page>
  );
}

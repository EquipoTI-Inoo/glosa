"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { AlexiaMark, Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth/AuthProvider";
import { brand } from "@/lib/brand";

type DemoInfo = {
  password: string;
  accounts: Array<{ email: string; name: string; role: string; roleLabel: string }>;
};

export function LoginView() {
  const router = useRouter();
  const { ready, session, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Segundo paso (2FA): tras validar la contraseña el servidor pide un código antes de abrir la sesión.
  const [twoFactor, setTwoFactor] = useState<{ destination: string } | null>(null);
  const [code, setCode] = useState("");
  const codeField = useRef<HTMLInputElement>(null);
  // Solo en modo demo de desarrollo (LEXIA_DEMO_MODE=true y NODE_ENV distinto de production).
  const [demo, setDemo] = useState<DemoInfo | null>(null);

  useEffect(() => {
    if (ready && session) router.replace("/inicio");
  }, [ready, session, router]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/demo", { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: ({ enabled?: boolean } & Partial<DemoInfo>) | null) => {
        if (cancelled || !data?.enabled || !data.password || !data.accounts?.length) return;
        setDemo({ password: data.password, accounts: data.accounts });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function authenticate(destination = "/inicio") {
    if (!email.trim() || !password.trim()) {
      setError("Ingresa tu correo corporativo y contraseña.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json()) as { error?: string; session?: typeof session; twoFactorRequired?: boolean };
      if (response.ok && data.twoFactorRequired) {
        setPassword("");
        setCode("");
        setTwoFactor({ destination });
        window.setTimeout(() => codeField.current?.focus(), 0);
        return;
      }
      if (!response.ok || !data.session) {
        setError(data.error || "No se pudo iniciar sesión. Revisa el correo y la contraseña.");
        return;
      }
      login(data.session);
      router.replace(destination);
    } catch {
      setError("No hay conexión con el servidor de autenticación.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void authenticate("/inicio");
  }

  async function onSubmitCode(event: FormEvent) {
    event.preventDefault();
    if (!twoFactor) return;
    if (!code.trim()) {
      setError("Ingresa el código de 6 dígitos de tu app o un código de recuperación.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; session?: typeof session };
      if (!response.ok || !data.session) {
        setError(data.error || "No se pudo verificar el código.");
        setCode("");
        // El desafío caducó o se agotaron los intentos: vuelve al primer paso.
        if (response.status === 401 && /vuelve a ingresar/i.test(data.error ?? "")) setTwoFactor(null);
        else codeField.current?.focus();
        return;
      }
      login(data.session);
      router.replace(twoFactor.destination);
    } catch {
      setError("No hay conexión con el servidor de autenticación.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell grid min-h-dvh w-full overflow-x-hidden bg-[#F4F6FA] text-[#111D36] lg:grid-cols-2">
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#0A1428] px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/fotos/hero-ciudad-atardecer.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(10,20,40,0.52) 0%, rgba(10,20,40,0.28) 42%, rgba(10,20,40,0.92) 100%)",
          }}
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" aria-label="LexIA, volver a la web pública">
            <Logo force="dark" />
          </Link>
          <Link href="/" className="text-[13px] font-medium text-white/85 transition hover:text-white">
            ← Volver a la web pública
          </Link>
        </div>

        <div className="relative z-10 max-w-[500px] py-10 lg:py-0">
          <p className="text-[14px] font-medium text-white/80">Espacio del estudio</p>

          <h1 className="mt-4 font-display text-[32px] font-normal leading-10 tracking-[-0.02em] text-white sm:text-[36px]">
            Cada análisis, respaldado en su fuente verificable.
          </h1>
          <p className="mt-5 text-[15px] leading-[1.65] text-white/85">{brand.loginQuote}</p>

          <div className="mt-7 flex items-start gap-3.5 rounded-[16px] border border-white/15 bg-[#0A1428]/65 p-4 text-[12.5px] leading-[1.55] text-white/75 backdrop-blur-md">
            <AlexiaMark size="sm" className="mt-0.5" />
            <span>
              <strong className="font-semibold text-white">Confidencialidad y criterio humano.</strong>{" "}
              {brand.confidentiality}
            </span>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center bg-[#F4F6FA] px-5 py-10 sm:px-10">
        {twoFactor ? (
          <form onSubmit={(event) => void onSubmitCode(event)} noValidate className="w-full max-w-[420px]">
            <p className="text-[14px] text-[#576072]">Verificación en dos pasos</p>
            <h2 className="mt-3 flex items-center gap-2.5 font-display text-[24px] font-normal leading-8 tracking-[-0.02em] text-[#111D36]">
              <ShieldCheck size={26} aria-hidden="true" className="text-[#C2A15A]" />
              Ingresa tu código
            </h2>
            <p className="mt-2.5 text-[14px] leading-[1.55] text-[#434B5B]">
              Abre tu app de autenticación (Google Authenticator, Authy…) y escribe el código de 6 dígitos de LexIA.
              Si no tienes el teléfono, usa uno de tus códigos de recuperación.
            </p>
            <div className="mt-7 space-y-4">
              <div>
                <label htmlFor="codigo-2fa" className="block text-[12.5px] font-semibold text-[#111D36]">
                  Código de verificación
                </label>
                <input
                  id="codigo-2fa"
                  ref={codeField}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="text"
                  autoComplete="one-time-code"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={32}
                  placeholder="123456"
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  className="lx-input mt-1.5 font-mono tracking-[0.2em]"
                />
              </div>
              {error && (
                <p id="login-error" role="alert" className="text-[13px] text-[#B42336]">
                  {error}
                </p>
              )}
              <button type="submit" className="lx-btn lx-btn-primary lx-btn-lg w-full" disabled={busy}>
                <span>{busy ? "Verificando…" : "Verificar y entrar"}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setTwoFactor(null);
                  setCode("");
                  setError(null);
                }}
                className="lx-btn lx-btn-secondary lx-btn-lg w-full"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Volver
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={onSubmit} className="w-full max-w-[420px]">
          <p className="text-[14px] text-[#576072]">Acceso al estudio</p>
          <h2 className="mt-3 font-display text-[24px] font-normal leading-8 tracking-[-0.02em] text-[#111D36]">
            Bienvenido a LexIA
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.55] text-[#434B5B]">
            Ingresa con tu cuenta del estudio. La sesión queda protegida en el servidor.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label htmlFor="correo" className="block text-[12.5px] font-semibold text-[#111D36]">
                Correo corporativo
              </label>
              <input
                id="correo"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@estudio.pe"
                autoComplete="username"
                className="lx-input mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="clave" className="block text-[12.5px] font-semibold text-[#111D36]">
                Contraseña
              </label>
              <div className="relative mt-1.5">
                <input
                  id="clave"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  className="lx-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Ocultar contraseña" : "Ver contraseña"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#576072] hover:text-[#111D36]"
                >
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {demo && (
            <div>
              <span className="block text-[12.5px] font-semibold text-[#111D36]">Perfiles de demostración</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {demo.accounts.map((profile) => (
                  <button
                    key={profile.email}
                    type="button"
                    onClick={() => {
                      setEmail(profile.email);
                      setPassword(demo.password);
                    }}
                    className={
                      email === profile.email
                        ? "lx-chip is-active justify-center"
                        : "lx-chip justify-center"
                    }
                  >
                    {profile.roleLabel}
                  </button>
                ))}
              </div>
            </div>
            )}

            {error && <p role="alert" className="text-[13px] text-[#B42336]">{error}</p>}

            <button type="submit" className="lx-btn lx-btn-primary lx-btn-lg w-full" disabled={busy}>
              <span>{busy ? "Ingresando…" : "Entrar a la plataforma"}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void authenticate("/chat")}
              className="lx-btn lx-btn-secondary lx-btn-lg w-full"
            >
              Ir directo a Alexia
            </button>
          </div>

          {demo ? (
            <p className="mt-6 text-center text-[11.5px] leading-[1.5] text-[#576072]">
              Modo demostración (solo desarrollo): {demo.accounts.map((account) => account.email).join(", ")}.
            </p>
          ) : (
            <p className="mt-6 text-center text-[11.5px] leading-[1.5] text-[#576072]">
              ¿No tienes cuenta? Pide el acceso al administrador de tu estudio.
            </p>
          )}
        </form>
        )}
      </section>
    </main>
  );
}

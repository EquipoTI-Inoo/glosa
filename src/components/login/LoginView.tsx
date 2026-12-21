"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth/AuthProvider";
import { demoProfiles, type RoleId } from "@/lib/auth/session";
import { brand } from "@/lib/brand";

export function LoginView() {
  const router = useRouter();
  const { ready, session, login } = useAuth();
  const [email, setEmail] = useState("elena.vargas@estudio.pe");
  const [password, setPassword] = useState("demostracion");
  const [show, setShow] = useState(false);
  const [role, setRole] = useState<RoleId>("socia");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && session) router.replace("/");
  }, [ready, session, router]);

  function enter(nextEmail = email) {
    const profile = demoProfiles.find((item) => item.role === role) ?? demoProfiles[0];
    login({
      ...profile,
      email: nextEmail.trim() || profile.email,
    });
    router.replace("/");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Ingrese el correo corporativo y la contraseña.");
      return;
    }
    enter();
  }

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <section className="flex flex-col justify-between border-b border-border px-6 py-8 lg:border-b-0 lg:border-r lg:px-12 lg:py-12">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="font-serif text-2xl">{brand.name}</span>
        </div>
        <div className="max-w-md py-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">
            Estudios jurídicos · Perú
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-tight tracking-tight lg:text-5xl">
            Anotar al margen. Citar la fuente. Decidir con criterio.
          </h1>
          <p className="mt-5 text-sm leading-7 text-ink-2">{brand.loginQuote}</p>
        </div>
        <p className="max-w-md text-xs leading-5 text-ink-3">{brand.confidentiality}</p>
      </section>

      <section className="flex items-center px-6 py-10 lg:px-16">
        <div className="w-full max-w-md">
          <h2 className="font-serif text-3xl">Ingresar al estudio</h2>
          <p className="mt-2 text-sm text-ink-2">
            Use el correo corporativo o un acceso de demostración. Cualquier contraseña abre la sesión de prueba.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <label className="block text-sm">
              Correo corporativo
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-md border border-border-strong bg-card px-3 py-2"
                autoComplete="username"
              />
            </label>
            <label className="block text-sm">
              Contraseña
              <span className="relative mt-1 block">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-md border border-border-strong bg-card px-3 py-2 pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 text-ink-2"
                  onClick={() => setShow((value) => !value)}
                  aria-label={show ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>
            {error && <p className="text-sm text-risk-high">{error}</p>}
            <button type="submit" className="w-full rounded-md bg-primary px-3 py-2.5 text-sm text-primary-foreground">
              Continuar
            </button>
          </form>

          <div className="mt-4 grid gap-2">
            <button
              type="button"
              className="rounded-md border border-border px-3 py-2.5 text-sm hover:bg-surface-2"
              onClick={() => enter()}
            >
              Continuar con Microsoft 365
            </button>
            <button
              type="button"
              className="rounded-md border border-border px-3 py-2.5 text-sm hover:bg-surface-2"
              onClick={() => enter()}
            >
              Continuar con Google Workspace
            </button>
          </div>

          <fieldset className="mt-8">
            <legend className="text-sm font-medium">Acceso rápido de demostración</legend>
            <div className="mt-3 grid gap-2">
              {demoProfiles.map((profile) => (
                <label
                  key={profile.role}
                  className="flex cursor-pointer items-start gap-3 rounded-md border border-border px-3 py-2"
                >
                  <input
                    type="radio"
                    name="perfil"
                    checked={role === profile.role}
                    onChange={() => {
                      setRole(profile.role);
                      setEmail(profile.email);
                    }}
                  />
                  <span>
                    <span className="block text-sm font-medium">{profile.roleLabel}</span>
                    <span className="block text-xs text-ink-2">
                      {profile.name} · {profile.email}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="mt-3 w-full rounded-md bg-primary px-3 py-2.5 text-sm text-primary-foreground"
              onClick={() => enter()}
            >
              Entrar con el perfil seleccionado
            </button>
          </fieldset>
        </div>
      </section>
    </div>
  );
}

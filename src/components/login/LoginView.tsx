"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Eye, EyeOff } from "lucide-react";
import { AlexiaMark, Logo } from "@/components/brand/Logo";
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
  const [demoMode, setDemoMode] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && session) router.replace("/inicio");
  }, [ready, session, router]);

  function enter(destination = "/inicio", nextEmail = email) {
    const profile = demoProfiles.find((item) => item.role === role) ?? demoProfiles[0];
    login({
      ...profile,
      email: nextEmail.trim() || profile.email,
    });
    router.replace(destination);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Ingresa tu correo corporativo y contraseña.");
      return;
    }
    enter("/inicio");
  }

  return (
    <main className="grid min-h-dvh w-full overflow-x-hidden bg-[#F6F1EC] text-[#1B1626] lg:grid-cols-2">
      {/* Left warm sunset city photo panel (v6 AGG) */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#120E1B] px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14 lg:py-12">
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
              "linear-gradient(180deg, rgba(18,14,27,0.52) 0%, rgba(18,14,27,0.28) 42%, rgba(22,14,36,0.92) 100%)",
          }}
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" aria-label="LexIA, volver a la web pública">
            <Logo force="dark" />
          </Link>
          <Link
            href="/"
            className="text-[13px] font-medium text-white/85 transition hover:text-white"
          >
            ← Volver a la web pública
          </Link>
        </div>

        <div className="relative z-10 max-w-[500px] py-10 lg:py-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[12.5px] font-medium text-white/95 backdrop-blur-md">
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full text-[#1B1626]"
              style={{ background: "linear-gradient(100deg, #FFC49A 0%, #F49AB6 48%, #B98AF0 100%)" }}
            >
              <Check size={10} strokeWidth={3} />
            </span>
            Espacio del estudio
          </span>

          <h1 className="mt-5 font-display text-[36px] font-extrabold leading-[1.03] tracking-[-0.04em] text-white sm:text-[48px]">
            Cada análisis, respaldado en{" "}
            <span className="v6-grad">su fuente verificable.</span>
          </h1>
          <p className="mt-5 text-[15px] leading-[1.65] text-white/85">{brand.loginQuote}</p>

          <div className="mt-7 flex items-start gap-3.5 rounded-[16px] border border-white/15 bg-[#120E1B]/65 p-4 text-[12.5px] leading-[1.55] text-white/75 backdrop-blur-md">
            <AlexiaMark size="sm" className="mt-0.5" />
            <span>
              <strong className="font-semibold text-white">
                Confidencialidad y criterio humano.
              </strong>{" "}
              {brand.confidentiality}
            </span>
          </div>
        </div>
      </section>

      {/* Right cream login panel (v6 AGG) */}
      <section className="flex items-center justify-center bg-[#F6F1EC] px-5 py-10 sm:px-10">
        <form onSubmit={onSubmit} className="w-full max-w-[420px]">
          <span className="v6-eyebrow">Acceso al estudio</span>
          <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.035em] text-[#1B1626]">
            Bienvenido a <span className="v6-grad">LexIA</span>
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.55] text-[#4A4356]">
            Ingresa con tu cuenta corporativa o recorre el entorno ilustrativo.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label htmlFor="correo" className="block text-[12.5px] font-semibold text-[#1B1626]">
                Correo corporativo
              </label>
              <input
                id="correo"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@estudio.pe"
                autoComplete="username"
                className="mt-1.5 h-12 w-full rounded-[12px] border border-[#1B1626]/12 bg-white px-4 text-[14px] text-[#1B1626] outline-none focus:border-[#6D3BE6]"
              />
            </div>

            <div>
              <label htmlFor="clave" className="block text-[12.5px] font-semibold text-[#1B1626]">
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
                  className="h-12 w-full rounded-[12px] border border-[#1B1626]/12 bg-white px-4 pr-11 text-[14px] text-[#1B1626] outline-none focus:border-[#6D3BE6]"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Ocultar contraseña" : "Ver contraseña"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#665F72] hover:text-[#1B1626]"
                >
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[12.5px] font-semibold text-[#1B1626]">
                Perfil de demostración
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {demoProfiles.map((profile) => (
                  <button
                    key={profile.role}
                    type="button"
                    onClick={() => {
                      setRole(profile.role);
                      setEmail(profile.email);
                    }}
                    className={
                      role === profile.role
                        ? "rounded-[10px] border border-[#6D3BE6] bg-[#F1ECF4] px-2 py-2 font-display text-[12px] font-bold text-[#5B2BC4]"
                        : "rounded-[10px] border border-[#1B1626]/10 bg-white px-2 py-2 text-[12px] font-medium text-[#4A4356] hover:border-[#6D3BE6]/40"
                    }
                  >
                    {profile.roleLabel.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5 text-[12.5px] text-[#4A4356]">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={demoMode}
                  onChange={(e) => setDemoMode(e.target.checked)}
                  className="accent-[#6D3BE6]"
                />
                Entorno de demostración
              </label>
              <span className="font-semibold text-[#5B2BC4]">¿Olvidaste tu clave?</span>
            </div>

            {error && <p className="text-[13px] text-[#B42336]">{error}</p>}

            <button type="submit" className="v6-btn-violet w-full !py-3.5">
              <span>Entrar a la plataforma</span>
              <span className="inline-grid h-6 w-6 place-items-center rounded-[7px] bg-white/20">
                <ArrowUpRight size={14} />
              </span>
            </button>

            <div className="flex items-center gap-3 py-1 text-[12px] text-[#665F72]">
              <span className="h-px flex-1 bg-[#1B1626]/10" />
              <span>o</span>
              <span className="h-px flex-1 bg-[#1B1626]/10" />
            </div>

            <button
              type="button"
              onClick={() => enter("/chat")}
              className="flex h-12 w-full items-center justify-center rounded-[12px] border border-[#1B1626]/12 bg-white font-display text-[14px] font-bold text-[#1B1626] transition hover:bg-[#EFE8E1]"
            >
              Ir directo a Alexia
            </button>
          </div>

          <p className="mt-6 text-center text-[11.5px] leading-[1.5] text-[#665F72]">
            Acceso de demostración sin autenticación real · Datos ilustrativos
          </p>
        </form>
      </section>
    </main>
  );
}

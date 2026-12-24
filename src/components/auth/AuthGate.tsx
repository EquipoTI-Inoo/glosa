"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/auth/session";
import { isHiddenModule } from "@/lib/features";
import Link from "next/link";

export function AuthGate({ children }: { children: ReactNode }) {
  const { ready, session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && !session) router.replace("/login");
    if (ready && session && isHiddenModule(pathname)) router.replace("/inicio");
  }, [ready, session, router, pathname]);

  if (ready && session && isHiddenModule(pathname)) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background text-sm text-ink-2">
        Volviendo al inicio…
      </div>
    );
  }

  if (!ready || !session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background text-sm text-ink-2">
        Abriendo LexIA…
      </div>
    );
  }

  if (!canAccess(session.role, pathname)) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg px-6 py-16">
          <h1 className="text-2xl font-medium">Módulo fuera de esta vista</h1>
          <p className="mt-3 text-sm leading-6 text-ink-2">
            El perfil {session.roleLabel} no incluye esta pantalla. Cambie de perfil en el inicio de
            sesión para revisar el resto del estudio.
          </p>
          <Link href="/inicio" className="mt-6 inline-block text-sm text-primary-text underline">
            Volver al inicio
          </Link>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}

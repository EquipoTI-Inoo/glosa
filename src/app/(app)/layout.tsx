import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AuthGate } from "@/components/auth/AuthGate";
import { ThemeBoot } from "@/components/theme/ThemeBoot";
import { AuthProvider } from "@/lib/auth/AuthProvider";

/** La app privada nunca se indexa (además de la cabecera X-Robots-Tag en next.config). */
export const metadata: Metadata = {
  title: "LexIA · Plataforma del estudio",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ThemeBoot />
      <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-ink-2">Abriendo el estudio…</div>}>
        <AuthGate>{children}</AuthGate>
      </Suspense>
    </AuthProvider>
  );
}

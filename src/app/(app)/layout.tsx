import { Suspense, type ReactNode } from "react";
import { AuthGate } from "@/components/auth/AuthGate";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-ink-2">Abriendo el estudio…</div>}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}

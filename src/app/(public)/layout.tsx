import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { JsonLd } from "@/components/public/JsonLd";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicHeader } from "@/components/public/PublicHeader";
import { RevealObserver } from "@/components/public/RevealObserver";
import { organizationLd } from "@/lib/seo/jsonld";

/** Cabecera mínima mientras se resuelve la ruta (mismo alto: sin saltos de layout). */
function HeaderFallback() {
  return (
    <header className="pub-night fixed inset-x-0 top-0 z-50 border-b border-transparent">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label="LexIA, inicio">
          <Logo force="dark" />
        </Link>
        <Link href="/demo" className="v6-btn-violet !min-h-9 !px-4 !py-1.5 !text-[14px]">Solicitar demo</Link>
      </div>
    </header>
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="pub flex min-h-dvh flex-col overflow-x-clip">
      <Suspense fallback={<HeaderFallback />}>
        <PublicHeader />
      </Suspense>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <PublicFooter />
      <Suspense fallback={null}>
        <RevealObserver />
      </Suspense>
      <JsonLd data={organizationLd()} />
    </div>
  );
}

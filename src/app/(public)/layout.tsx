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
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="mx-auto flex h-[60px] max-w-[1240px] items-center justify-between rounded-[18px] border border-white/10 bg-[#16101F]/62 px-3 text-white backdrop-blur-xl sm:pl-5">
        <Link href="/" aria-label="LexIA, inicio">
          <Logo force="dark" />
        </Link>
        <Link href="/demo" className="v6-btn-violet !py-2 !text-[13px]">Solicitar demo</Link>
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

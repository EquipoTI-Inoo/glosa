import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#F6F1EC] px-4 text-[#1B1626]">
      <div className="w-full max-w-md rounded-[18px] border border-[#E4DCD3] bg-white p-6 text-center shadow-sm">
        <div className="flex justify-center">
          <Logo force="dark" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#5B2BC4]">Error 404</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em]">No encontramos esta página</h1>
        <p className="mt-3 text-sm leading-6 text-[#4A4356]">
          La ruta no existe o cambió de lugar. Puedes volver al inicio del estudio o a la página pública de LexIA.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/inicio" className="rounded-[12px] bg-[#6D3BE6] px-4 py-2 text-sm font-medium text-white">
            Ir a inicio
          </Link>
          <Link href="/" className="rounded-[12px] border border-[#E4DCD3] px-4 py-2 text-sm font-medium">
            Ir a la página pública
          </Link>
        </div>
      </div>
    </main>
  );
}

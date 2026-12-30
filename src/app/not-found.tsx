import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "Página no encontrada | LexIA",
  description: "La página que buscas no existe o cambió de lugar.",
  robots: { index: false, follow: false },
};

const LINKS = [
  { href: "/", label: "Inicio", text: "Qué es LexIA y cómo funciona." },
  { href: "/funcionalidades", label: "Funcionalidades", text: "Todos los módulos de la plataforma." },
  { href: "/blog", label: "Blog", text: "Guías de IA jurídica para estudios en Perú." },
  { href: "/demo", label: "Solicitar demostración", text: "Coordina una demo con tu equipo." },
];

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#0A1428] px-4 py-16 text-white">
      <div aria-hidden="true" className="absolute -right-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#1B2F5B]/30 blur-[110px]" />
      <div aria-hidden="true" className="absolute -bottom-24 -left-24 h-[300px] w-[300px] rounded-full bg-[#BFD0EA]/15 blur-[100px]" />
      <div className="relative w-full max-w-2xl">
        <Link href="/" aria-label="LexIA, inicio">
          <Logo force="dark" />
        </Link>
        <p className="mt-10 font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#D9C089]">Error 404</p>
        <h1 className="mt-3 font-display text-[40px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[54px]">
          No encontramos esta página
        </h1>
        <p className="mt-4 max-w-[520px] text-[16px] leading-[1.7] text-white/78">
          La ruta no existe o cambió de lugar. Estas secciones pueden ayudarte a retomar el camino.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group flex items-start justify-between gap-3 rounded-[18px] border border-white/12 bg-white/[0.05] p-4 transition hover:bg-white/[0.1]">
                <span>
                  <span className="block font-display text-[16px] font-bold">{l.label}</span>
                  <span className="mt-1 block text-[13.5px] text-white/70">{l.text}</span>
                </span>
                <ArrowRight size={16} className="mt-1 shrink-0 text-[#D9C089]" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-[13.5px] text-white/60">
          ¿Eres parte de un estudio? <Link href="/inicio" className="font-semibold text-white underline underline-offset-4">Ve al inicio de tu estudio</Link> o{" "}
          <Link href="/login" className="font-semibold text-white underline underline-offset-4">ingresa a la plataforma</Link>.
        </p>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { NavIcon } from "@/components/public/NavIcon";
import { FEATURE_MENU, MAIN_NAV } from "@/lib/public/nav";
import { cn } from "@/lib/cn";

export function PublicHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileFeatures, setMobileFeatures] = useState(false);
  const megaId = useId();
  const mobileId = useId();
  const megaWrapRef = useRef<HTMLDivElement>(null);
  const megaButtonRef = useRef<HTMLButtonElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!megaOpen && !mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (megaOpen) {
        setMegaOpen(false);
        megaButtonRef.current?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (megaOpen && megaWrapRef.current && !megaWrapRef.current.contains(event.target as Node)) setMegaOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [megaOpen, mobileOpen]);

  const closeAll = () => {
    setMegaOpen(false);
    setMobileOpen(false);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const featuresActive = pathname.startsWith("/funcionalidades");

  return (
    <header
      className={cn(
        "pub-night fixed inset-x-0 top-0 z-50 border-b transition-colors duration-200",
        scrolled || megaOpen || mobileOpen ? "border-white/12" : "border-transparent",
      )}
    >
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <nav
          aria-label="Principal"
          className="flex h-16 items-center justify-between gap-3"
        >
          <Link href="/" aria-label="LexIA, inicio" className="shrink-0" onClick={closeAll}>
            <Logo force="dark" />
          </Link>

          <div ref={megaWrapRef} className="hidden items-center gap-1 text-[14px] font-medium lg:flex">
            <div className="relative">
              <button
                ref={megaButtonRef}
                type="button"
                aria-expanded={megaOpen}
                aria-controls={megaId}
                onClick={() => setMegaOpen((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-[10px] px-3 py-2 transition hover:bg-white/8 hover:text-white",
                  featuresActive || megaOpen ? "text-white" : "text-white/80",
                )}
              >
                Funcionalidades
                <ChevronDown size={14} aria-hidden="true" className={cn("transition-transform", megaOpen && "rotate-180")} />
              </button>
            </div>
            {MAIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "rounded-[10px] px-3 py-2 transition hover:bg-white/8 hover:text-white",
                  isActive(item.href) ? "text-white" : "text-white/80",
                )}
              >
                {item.label}
              </Link>
            ))}

            <div
              id={megaId}
              hidden={!megaOpen}
              className="absolute inset-x-0 top-full mx-auto max-w-[1240px] px-4 pt-2 sm:px-6 lg:px-10"
            >
              <div className="grid grid-cols-[1fr_1fr_1fr_0.9fr] gap-2 rounded-[16px] border border-white/12 bg-[#111D36] p-3 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]">
                {FEATURE_MENU.map((group) => (
                  <div key={group.title} className="p-2">
                    <p className="px-2 pb-2 text-[13px] font-medium text-white/60">{group.title}</p>
                    <ul className="space-y-0.5">
                      {group.items.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={closeAll}
                            className="group flex items-start gap-3 rounded-[12px] p-2 transition hover:bg-white/[0.07]"
                          >
                            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-white/[0.07] text-[#9DBBFF]">
                              <NavIcon name={item.icon} size={15} />
                            </span>
                            <span>
                              <span className="block font-display text-[13.5px] font-semibold text-white">{item.label}</span>
                              <span className="mt-0.5 block text-[12.5px] leading-[1.45] text-white/68">{item.description}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <Link
                  href="/funcionalidades"
                  onClick={closeAll}
                  className="flex flex-col justify-end rounded-[10px] bg-[#1A2A4A] p-4 transition hover:bg-[#22355B]"
                >
                  <span className="text-[13px] font-medium text-white/70">Plataforma</span>
                  <span className="mt-2 font-display text-[18px] font-semibold leading-tight tracking-[-0.02em] text-white">
                    Todos los módulos de <span className="v6-grad">LexIA</span>
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-white">
                    Ver funcionalidades <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden rounded-[10px] px-3 py-2 text-[13.5px] font-semibold text-white/90 hover:text-white sm:inline-block">
              Ingresar
            </Link>
            <Link href="/demo" onClick={closeAll} className="v6-btn-violet !min-h-9 !px-4 !py-1.5 !text-[14px]">
              <span className="hidden sm:inline">Solicitar demo</span>
              <span className="sm:hidden">Demo</span>
            </Link>
            <button
              ref={mobileButtonRef}
              type="button"
              aria-expanded={mobileOpen}
              aria-controls={mobileId}
              aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-white/15 bg-white/10 text-white lg:hidden"
            >
              {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </nav>

        <div
          id={mobileId}
          hidden={!mobileOpen}
          className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-white/12 py-4 text-white lg:hidden"
        >
          <button
            type="button"
            aria-expanded={mobileFeatures}
            onClick={() => setMobileFeatures((v) => !v)}
            className="flex w-full items-center justify-between rounded-[12px] px-3 py-3 font-display text-[15px] font-semibold"
          >
            Funcionalidades
            <ChevronDown size={16} aria-hidden="true" className={cn("transition-transform", mobileFeatures && "rotate-180")} />
          </button>
          {mobileFeatures && (
            <div className="space-y-3 px-1 pb-2">
              {FEATURE_MENU.map((group) => (
                <div key={group.title}>
                  <p className="px-2 pb-1 pt-2 text-[13px] font-medium text-white/60">{group.title}</p>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} onClick={closeAll} className="flex items-center gap-3 rounded-[10px] px-2 py-2 text-[14px] text-white/90 hover:bg-white/[0.06]">
                          <NavIcon name={item.icon} size={15} className="text-[#9DBBFF]" />
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <Link href="/funcionalidades" onClick={closeAll} className="block px-2 pt-1 text-[14px] font-semibold text-[#9DBBFF]">
                Ver todas las funcionalidades →
              </Link>
            </div>
          )}
          <ul className="border-t border-white/10 pt-2">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeAll}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="block rounded-[12px] px-3 py-3 font-display text-[15px] font-semibold hover:bg-white/[0.06]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
            <Link href="/login" onClick={closeAll} className="v6-btn-white">
              Ingresar
            </Link>
            <Link href="/demo" onClick={closeAll} className="v6-btn-violet">
              Solicitar demo
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

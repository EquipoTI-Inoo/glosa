"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Menu, Plus, Search, Settings } from "lucide-react";
import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import { Logo } from "@/components/brand/Logo";
import { TourHelpButton } from "@/components/tour/TourHelpButton";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

const CREATE = [
  { href: "/clientes", label: "Cliente" },
  { href: "/casos", label: "Caso" },
  { href: "/plazos", label: "Plazo" },
  { href: "/redactor", label: "Escrito" },
];

export function Topbar() {
  const router = useRouter();
  const { session } = useAuth();
  const { setSidebarOpen, setCommandOpen, alexiaOpen, setAlexiaOpen, alexiaBusy, collapsed } = useWorkspace();
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);
  const createRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!createOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!createRef.current?.contains(event.target as Node)) setCreateOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [createOpen]);

  const firstName = session?.name?.trim().split(/\s+/)[0] ?? "Cuenta";

  return (
    <header className="no-print flex h-12 w-full shrink-0 items-center gap-2 bg-[#0A1428] px-3 text-white lg:px-4">
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-white/80 hover:bg-white/10 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu size={16} strokeWidth={1.5} />
      </button>

      <Link
        href="/inicio"
        className={cn("hidden shrink-0 items-center pl-2 lg:inline-flex", collapsed ? "lg:w-auto lg:pr-2" : "lg:w-[212px]")}
        aria-label="LexIA, inicio"
      >
        <Logo force="dark" className="h-6" />
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-[480px]">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Buscar en el caso o normativa"
          className="inline-flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-[14px] font-medium text-white transition hover:border-white/35 hover:bg-white/15"
        >
          <span className="truncate">Buscar en LexIA</span>
          <kbd className="ml-auto hidden font-mono text-[11px] font-normal text-white/60 md:inline">⌘K</kbd>
          <Search size={16} className="ml-auto shrink-0 md:ml-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-tour="alexia-toggle"
          onClick={() => {
            if (pathname.startsWith("/chat")) document.querySelector<HTMLTextAreaElement>("#contenido-principal textarea")?.focus();
            else setAlexiaOpen(!alexiaOpen);
          }}
          aria-label={alexiaOpen ? "Cerrar Alexia" : "Abrir Alexia"}
          aria-pressed={alexiaOpen}
          title="Alexia (⌘J)"
          className={cn(
            "alexia-spark-host inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-full border transition",
            alexiaOpen ? "border-[#C2A15A] bg-white/20" : "border-white/20 bg-white/10 hover:border-white/35 hover:bg-white/15",
          )}
        >
          <AlexiaSpark size={18} tone="light" motion={alexiaBusy ? "thinking" : "idle"} />
        </button>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <div ref={createRef} className="relative">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/10"
            aria-label="Crear"
            aria-expanded={createOpen}
            aria-haspopup="menu"
            onClick={() => setCreateOpen((value) => !value)}
          >
            <Plus size={16} strokeWidth={1.5} />
          </button>
          {createOpen && (
            <div role="menu" aria-label="Crear" className="absolute right-0 top-full z-50 mt-1 min-w-[160px] rounded-[8px] border border-border bg-card p-1 text-ink shadow-lg">
              {CREATE.filter((item) => !session || canAccess(session.role, item.href)).map((item) => (
                <button
                  key={item.href}
                  type="button"
                  role="menuitem"
                  className="flex h-9 w-full items-center rounded-[6px] px-3 text-left text-sm hover:bg-surface-2"
                  onClick={() => {
                    setCreateOpen(false);
                    router.push(item.href);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <TourHelpButton />
        <Link
          href="/perfil"
          className="hidden h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/10 sm:inline-flex"
          aria-label="Ajustes"
          title="Ajustes"
        >
          <Settings size={16} strokeWidth={1.5} />
        </Link>
        <Link
          href="/plazos"
          className="hidden h-8 w-8 items-center justify-center rounded-full text-white/85 hover:bg-white/10 sm:inline-flex"
          aria-label="Notificaciones de plazos"
          title="Plazos"
        >
          <Bell size={16} strokeWidth={1.5} />
        </Link>
        <Link
          href="/perfil"
          aria-label="Mi perfil"
          className="ml-2 inline-flex h-8 max-w-[140px] items-center gap-2 rounded-full px-1.5 text-[13px] text-white/90 hover:bg-white/10"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B2F5B] text-[11px] font-medium ring-1 ring-[#C2A15A]/70">
            {(session?.name ?? "A").slice(0, 1)}
          </span>
          <span className="hidden truncate sm:inline">{firstName}</span>
        </Link>
      </div>
    </header>
  );
}

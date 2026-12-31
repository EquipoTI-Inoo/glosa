"use client";

import { Menu, MessageSquare, Moon, Search, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { shouldHideAskBar } from "@/lib/alexia/suggestions";
import { TourHelpButton } from "@/components/tour/TourHelpButton";
import { useWorkspace } from "@/lib/store/workspace";

export function Topbar() {
  const {
    setSidebarOpen,
    setCommandOpen,
    theme,
    toggleTheme,
    askBarHidden,
    setAskBarHidden,
    setAlexiaOpen,
  } = useWorkspace();
  const pathname = usePathname();
  // En móvil la barra flotante ya abre a Alexia: no se duplica el botón en la cabecera.
  const askBarVisible = !askBarHidden && !shouldHideAskBar(pathname);

  return (
    <header className="no-print flex h-11 shrink-0 items-center gap-2 border-b border-border bg-card px-4 lg:px-6">
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-ink lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu size={16} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Buscar en el caso o normativa"
        className="inline-flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-border bg-background px-3 text-[14px] text-ink-3 transition hover:border-border-strong sm:max-w-[420px]"
      >
        <Search size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
        <span className="truncate">Buscar en el caso o normativa…</span>
        <kbd className="ml-auto hidden rounded-[6px] border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-3 md:inline">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {askBarHidden && (
          <button
            type="button"
            onClick={() => setAskBarHidden(false)}
            className="lx-btn lx-btn-secondary hidden sm:inline-flex"
          >
            <MessageSquare size={16} strokeWidth={1.5} aria-hidden="true" />
            Mostrar Alexia
          </button>
        )}
        {!askBarVisible && (
        <button
          type="button"
          onClick={() => setAlexiaOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-ink-2 lg:hidden"
          aria-label="Abrir Alexia"
        >
          <MessageSquare size={16} strokeWidth={1.5} />
        </button>
        )}
        <TourHelpButton />
        <button
          type="button"
          onClick={toggleTheme}
          className="lx-icon-btn"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
        >
          {theme === "dark" ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
        </button>
      </div>
    </header>
  );
}

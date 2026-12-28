"use client";

import { Menu, MessageSquare, Moon, Search, Sun } from "lucide-react";
import { casePrimaryLabel } from "@/lib/cases/display";
import { usePathname } from "next/navigation";
import { shouldHideAskBar } from "@/lib/alexia/suggestions";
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
    cases,
    contextMatter,
    setActiveMatterId,
    clearActiveMatter,
  } = useWorkspace();
  const pathname = usePathname();
  // En móvil la barra flotante ya abre a Alexia: no se duplica el botón en la cabecera.
  const askBarVisible = !askBarHidden && !shouldHideAskBar(pathname);

  return (
    <header className="no-print flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur-sm lg:h-[60px] lg:px-8">
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border bg-card text-ink hover:bg-surface-2 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu size={17} />
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Buscar en el caso o normativa"
        className="inline-flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-[12px] border border-border bg-card px-3.5 text-[13px] text-ink-3 shadow-xs transition hover:border-border-strong sm:max-w-[420px]"
      >
        <Search size={14} className="shrink-0" aria-hidden="true" />
        <span className="truncate">Buscar en el caso o normativa…</span>
        <kbd className="ml-auto hidden rounded-[6px] border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3 md:inline">
          ⌘K
        </kbd>
      </button>

      <label className="ml-auto hidden min-w-0 items-center gap-1.5 text-[12px] text-ink-2 sm:flex">
        <span className="shrink-0">Expediente</span>
        <select
          aria-label="Expediente en contexto"
          value={contextMatter?.id ?? ""}
          onChange={(event) => {
            if (event.target.value) setActiveMatterId(event.target.value);
            else clearActiveMatter();
          }}
          className="h-9 max-w-[220px] truncate rounded-[12px] border border-border bg-card px-2 text-[12px] text-ink"
        >
          <option value="">Sin expediente</option>
          {cases.map((matter) => (
            <option key={matter.id} value={matter.id}>
              {casePrimaryLabel(matter)} · {matter.representedParty}
            </option>
          ))}
        </select>
      </label>

      <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
        {askBarHidden && (
          <button
            type="button"
            onClick={() => setAskBarHidden(false)}
            className="hidden h-9 items-center gap-1.5 rounded-[12px] border border-border bg-card px-3 text-[12px] text-ink-2 hover:bg-surface-2 sm:inline-flex"
          >
            <MessageSquare size={14} aria-hidden="true" />
            Mostrar Alexia
          </button>
        )}
        {!askBarVisible && (
        <button
          type="button"
          onClick={() => setAlexiaOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 hover:bg-surface-2 lg:hidden"
          aria-label="Abrir Alexia"
        >
          <MessageSquare size={15} />
        </button>
        )}
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 transition hover:bg-surface-2 hover:text-ink"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
}

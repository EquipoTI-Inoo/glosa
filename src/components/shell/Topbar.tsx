"use client";

import { Menu, MessageSquare, Moon, Search, Sun } from "lucide-react";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

export function Topbar() {
  const {
    matters,
    activeMatter,
    setActiveMatterId,
    setSidebarOpen,
    setCommandOpen,
    theme,
    toggleTheme,
    askBarHidden,
    setAskBarHidden,
    setAlexiaOpen,
  } = useWorkspace();

  return (
    <header className="no-print flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="rounded-[10px] border border-border bg-card p-2 text-ink hover:bg-surface-2 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={17} />
        </button>

        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <label className="flex min-w-0 items-center gap-1.5 text-[13.5px] text-ink-2">
            <span className="hidden text-ink-3 sm:inline">Caso</span>
            <select
              value={activeMatter.id}
              onChange={(event) => setActiveMatterId(event.target.value)}
              aria-label="Caso activo"
              className="max-w-[180px] truncate rounded-[8px] border border-transparent bg-transparent font-display font-bold text-ink hover:border-border focus:border-border-strong sm:max-w-[360px]"
            >
              {matters.map((matter) => (
                <option key={matter.id} value={matter.id}>
                  {casePrimaryLabel(matter)} · {matter.representedParty}
                </option>
              ))}
            </select>
          </label>
          <span className="hidden md:inline-flex">
            <CaseIdentity matter={activeMatter} compact />
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="inline-flex h-10 items-center gap-2.5 rounded-[12px] border border-border bg-card px-3.5 text-[13px] text-ink-3 shadow-xs transition hover:border-border-strong sm:min-w-[240px] lg:min-w-[280px]"
        >
          <Search size={14} className="shrink-0" />
          <span className="hidden truncate sm:inline">Buscar en el caso o normativa…</span>
          <kbd className="ml-auto hidden rounded-[6px] border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3 md:inline">
            ⌘K
          </kbd>
        </button>
        {askBarHidden && (
          <button
            type="button"
            onClick={() => setAskBarHidden(false)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-border bg-card px-3 text-[12px] text-ink-2 hover:bg-surface-2"
          >
            <MessageSquare size={14} />
            Mostrar barra de Alexia
          </button>
        )}
        <button
          type="button"
          onClick={() => setAlexiaOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 hover:bg-surface-2 lg:hidden"
          aria-label="Abrir Alexia"
        >
          <MessageSquare size={15} />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-border bg-card text-ink-2 transition hover:bg-surface-2 hover:text-ink"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
          title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
}

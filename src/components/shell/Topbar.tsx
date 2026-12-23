"use client";

import { Menu, Moon, Search, Sun } from "lucide-react";
import { useWorkspace } from "@/lib/store/workspace";

export function Topbar() {
  const { activeMatter, cases, setActiveMatterId, theme, toggleTheme, setSidebarOpen, setCommandOpen } = useWorkspace();

  return (
    <header className="no-print flex items-center justify-between gap-3 border-b border-border bg-card px-3 py-2.5 lg:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          className="rounded-md p-2 hover:bg-surface-2 lg:hidden"
          onClick={() => setSidebarOpen(true)}
          aria-label="Abrir navegación"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <label className="flex min-w-0 items-center gap-2 text-sm">
            <span className="shrink-0 text-xs text-ink-2">Caso</span>
            <select
              value={activeMatter.id}
              onChange={(event) => setActiveMatterId(event.target.value)}
              className="min-w-0 max-w-[280px] truncate rounded-md border border-border bg-surface px-2 py-1 text-sm"
              aria-label="Caso activo"
            >
              {cases.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {item.title}
                </option>
              ))}
            </select>
          </label>
          <p className="cite truncate text-tinta">
            {activeMatter.code} · {activeMatter.client}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs text-ink-2"
        >
          <Search size={14} />
          <span className="hidden sm:inline">Buscar</span>
          <kbd className="hidden rounded border border-border px-1 font-mono text-[10px] md:inline">⌘K</kbd>
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-md p-2 hover:bg-surface-2"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}

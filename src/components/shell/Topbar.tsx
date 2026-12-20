"use client";

import { Menu, Moon, Sun } from "lucide-react";
import { brand } from "@/lib/brand";
import { useWorkspace } from "@/lib/store/workspace";

export function Topbar() {
  const { activeMatter, theme, toggleTheme, setSidebarOpen, setCommandOpen } = useWorkspace();

  return (
    <header className="no-print flex items-center justify-between gap-3 border-b border-line bg-surface px-3 py-2.5 lg:px-5">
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
          <p className="truncate text-sm font-medium">{activeMatter.title}</p>
          <p className="truncate text-xs text-muted">
            {activeMatter.code} · {activeMatter.client}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="hidden whitespace-nowrap rounded-md border border-line px-2.5 py-1.5 text-xs text-muted md:inline"
        >
          Buscar · Ctrl K
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-md p-2 hover:bg-surface-2"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <span className="hidden text-xs text-muted xl:inline">{brand.tagline}</span>
      </div>
    </header>
  );
}

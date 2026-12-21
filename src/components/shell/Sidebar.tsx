"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { navGroups } from "@/components/shell/nav";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout } = useAuth();
  const {
    matters,
    activeMatterId,
    setActiveMatterId,
    sidebarOpen,
    collapsed,
    setSidebarOpen,
    setCollapsed,
    theme,
  } = useWorkspace();
  const expanded = !collapsed;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSidebarOpen]);

  return (
    <>
      <div
        className={cn("no-print fixed inset-0 z-30 bg-ink/30 lg:hidden", sidebarOpen ? "block" : "hidden")}
        onClick={() => setSidebarOpen(false)}
      />
      <aside
        className={cn(
          "no-print z-40 flex h-dvh w-[272px] shrink-0 flex-col border-r border-border bg-sidebar",
          "fixed inset-y-0 left-0 transition-[width,transform] duration-150 ease-out lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-[68px]" : "lg:w-[272px]",
        )}
        aria-label="Navegación del estudio"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3">
          <Logo compact={collapsed} force={theme} />
          <button
            type="button"
            className="rounded-md p-2 text-ink-2 hover:bg-surface-3"
            onClick={() => {
              if (window.innerWidth < 1024) setSidebarOpen(false);
              else setCollapsed(!collapsed);
            }}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3" aria-label="Módulos">
          {navGroups.map((group) => {
            const items = group.items.filter((item) => !session || canAccess(session.role, item.href));
            if (!items.length) return null;
            return (
              <div key={group.label} className="mb-4">
                <p
                  className={cn(
                    "px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3",
                    !expanded && "lg:hidden",
                  )}
                >
                  {group.label}
                </p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={cn(
                        "mb-0.5 flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                        active ? "bg-primary-subtle text-primary-text" : "text-ink hover:bg-surface-3",
                      )}
                      onClick={() => {
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                    >
                      <Icon size={16} />
                      <span className={cn(!expanded && "lg:hidden")}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}

          <div className={cn("mt-2 border-t border-border pt-3", collapsed && "lg:hidden")}>
            <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">Asuntos</p>
            <ul className="mt-2 space-y-1">
              {matters.map((matter) => (
                <li key={matter.id}>
                  <button
                    type="button"
                    onClick={() => setActiveMatterId(matter.id)}
                    className={cn(
                      "w-full rounded-md px-2 py-2 text-left text-sm",
                      matter.id === activeMatterId ? "bg-surface-3" : "hover:bg-surface-3",
                    )}
                  >
                    <span className="cite block text-tinta">{matter.code}</span>
                    <span className="block truncate text-xs text-ink-2">{matter.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="border-t border-border p-3">
          <div className={cn("flex items-center gap-2", collapsed && "lg:justify-center")}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {session?.name
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
              <p className="truncate text-sm font-medium">{session?.name}</p>
              <p className="truncate text-xs text-ink-2">{session?.roleLabel}</p>
            </div>
            <button
              type="button"
              className={cn("rounded-md p-2 text-ink-2 hover:bg-surface-3", collapsed && "lg:hidden")}
              aria-label="Cerrar sesión"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

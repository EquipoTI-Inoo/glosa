"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, LogOut, MoreHorizontal, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { AlexiaMark } from "@/components/brand/Logo";
import { navGroups, navGroupsOpenByDefault } from "@/components/shell/nav";
import { useTour } from "@/components/tour/TourProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

const NAV_OPEN_KEY = "lexia.nav.groups";
const NAV_OPEN_EVENT = "lexia:nav-groups";

function readNavGroups() {
  try {
    return localStorage.getItem(NAV_OPEN_KEY) || "{}";
  } catch {
    return "{}";
  }
}

function subscribeNavGroups(onChange: () => void) {
  window.addEventListener(NAV_OPEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(NAV_OPEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function isActiveHref(pathname: string, href: string) {
  return href === "/inicio"
    ? pathname === "/inicio" || pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout } = useAuth();
  const {
    sidebarOpen,
    collapsed,
    setSidebarOpen,
    setCollapsed,
  } = useWorkspace();
  const { startTour } = useTour();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreGroup, setMoreGroup] = useState(navGroups.find((group) => group.label)?.label ?? "Expedientes");
  const closePassword = useCallback(() => setPasswordOpen(false), []);
  const expanded = !collapsed;
  const [pendingProposals, setPendingProposals] = useState(0);
  // Grupos plegables: se recuerda la elección; el grupo de la página activa siempre se ve abierto.
  const savedGroups = useSyncExternalStore(subscribeNavGroups, readNavGroups, () => "{}");
  const openGroups = useMemo(() => {
    try {
      const parsed = JSON.parse(savedGroups) as unknown;
      return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  }, [savedGroups]);

  function toggleGroup(label: string, open: boolean) {
    try {
      localStorage.setItem(NAV_OPEN_KEY, JSON.stringify({ ...openGroups, [label]: !open }));
    } catch {
      /* sin almacenamiento */
    }
    window.dispatchEvent(new Event(NAV_OPEN_EVENT));
  }

  useEffect(() => {
    function loadPending() {
      void fetch("/api/agents/proposals?status=pending", { credentials: "include" })
        .then(async (response) => {
          if (!response.ok) return;
          const data = (await response.json()) as { proposals?: unknown[] };
          setPendingProposals(data.proposals?.length ?? 0);
        })
        .catch(() => undefined);
    }
    loadPending();
    window.addEventListener("lexia:proposals-changed", loadPending);
    return () => window.removeEventListener("lexia:proposals-changed", loadPending);
  }, [pathname]);

  useEffect(() => {
    if (sidebarOpen) setSidebarOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const content = (
    <div className="relative flex h-full flex-col overflow-visible bg-[#0A1428] text-white">

      <div className="relative z-10 flex h-9 shrink-0 items-center justify-end px-2">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden rounded-[8px] p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
        >
          {collapsed ? <PanelLeftOpen size={16} strokeWidth={1.5} /> : <PanelLeftClose size={16} strokeWidth={1.5} />}
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-white/80 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Cerrar menú"
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2 [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin]" aria-label="Módulos de LexIA">
        {navGroups.map((group) => {
          const allowed = group.items.filter((item) => !session || canAccess(session.role, item.href));
          if (!allowed.length) return null;
          const hasActive = allowed.some((item) => isActiveHref(pathname, item.href));
          const collapsible = expanded && group.label !== "";
          const chosen = openGroups[group.label] ?? navGroupsOpenByDefault.includes(group.label);
          const open = !collapsible || hasActive || chosen;
          const listId = `nav-grupo-${group.label || "principal"}`.toLowerCase().replace(/\s+/g, "-");
          return (
            <div key={group.label || "principal"} className="mb-3">
              {collapsible && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label, open)}
                  disabled={hasActive}
                  aria-expanded={open}
                  aria-controls={listId}
                  className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1 text-left text-[12px] font-medium text-white/45 transition hover:text-white/75 disabled:cursor-default disabled:hover:text-white/45"
                >
                  {group.label}
                  {!hasActive && (
                    <ChevronRight
                      size={16}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={cn("transition-transform", open && "rotate-90")}
                    />
                  )}
                </button>
              )}
              {open && (
              <ul id={listId} className="space-y-0.5">
                {allowed.map((item) => {
                  const Icon = item.icon;
                  const active = isActiveHref(pathname, item.href);
                  const isAlexia = "isAlexia" in item && item.isAlexia;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-[30px] items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition",
                          active
                            ? "border border-[#C2A15A]/70 bg-white/10 font-medium text-white"
                            : "border border-transparent text-white/75 hover:bg-white/[0.06] hover:text-white",
                          collapsed && "justify-center px-2",
                        )}
                      >
                        {isAlexia ? (
                          <AlexiaMark size="xs" />
                        ) : (
                          <Icon size={16} strokeWidth={1.5} className="shrink-0 opacity-85" />
                        )}
                        {expanded && <span className="truncate">{item.label}</span>}
                        {expanded && item.href === "/equipo-ia" && pendingProposals > 0 && (
                          <span
                            className="ml-auto text-[12px] font-medium tabular-nums text-white/80"
                            aria-label={`${pendingProposals} propuestas pendientes`}
                          >
                            {pendingProposals}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              )}
            </div>
          );
        })}
        <button
          type="button"
          data-tour="nav-mas"
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          onClick={() => setMoreOpen((value) => !value)}
          className={cn(
            "mt-1 flex h-[30px] w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] text-white/75 hover:bg-white/[0.06] hover:text-white",
            collapsed && "justify-center px-2",
            moreOpen && "bg-white/10 text-white",
          )}
        >
          <MoreHorizontal size={16} strokeWidth={1.5} />
          {expanded && (
            <>
              <span>Más</span>
              <ChevronRight size={16} strokeWidth={1.5} className="ml-auto" />
            </>
          )}
        </button>
      </nav>

      {expanded && (
        <div className="relative z-10 mx-2 mb-2 rounded-[8px] bg-[#111D36] p-3">
          <p className="text-[13px] font-medium text-white">Completa tu configuración</p>
          <p className="mt-1 text-[12px] leading-4 text-white/65">Alexia te muestra el estudio en unos pasos.</p>
          <button
            type="button"
            className="mt-2 inline-flex h-8 w-full items-center justify-center rounded-[8px] bg-white text-[13px] font-medium text-[#0A1428] hover:bg-[#F4F6FA]"
            onClick={() => startTour("bienvenida")}
          >
            Continuar
          </button>
        </div>
      )}

      <div className="relative z-10 shrink-0 border-t border-white/10 px-3 py-2">
        {expanded ? (
          <div className="flex items-center justify-between text-[12px] text-white/60">
            <Link href="/" className="hover:text-white">← Web pública</Link>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => router.replace("/login"));
              }}
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <LogOut size={16} strokeWidth={1.5} />
              Salir
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              void logout().then(() => router.replace("/login"));
            }}
            className="flex w-full justify-center rounded-[8px] p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar sesión"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {moreOpen && (
        <div
          role="dialog"
          aria-label="Más módulos"
          className="absolute bottom-16 left-[calc(100%+4px)] z-50 flex w-[min(500px,calc(100vw-24px))] overflow-hidden rounded-[8px] border border-white/10 bg-[#111D36] text-white shadow-xl max-lg:fixed max-lg:inset-x-3 max-lg:bottom-20 max-lg:left-3 max-lg:w-auto"
        >
          <div className="w-[200px] shrink-0 border-r border-white/10 py-2">
            {navGroups.filter((group) => group.label).map((group) => (
              <button
                key={group.label}
                type="button"
                className={cn(
                  "flex h-[34px] w-full items-center justify-between px-3 text-left text-[13.5px]",
                  moreGroup === group.label ? "bg-white/10" : "hover:bg-white/[0.06]",
                )}
                onMouseEnter={() => setMoreGroup(group.label)}
                onClick={() => setMoreGroup(group.label)}
              >
                {group.label}
                <ChevronRight size={16} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1 py-2">
            {(navGroups.find((group) => group.label === moreGroup)?.items ?? [])
              .filter((item) => !session || canAccess(session.role, item.href))
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex h-[34px] items-center px-3 text-[13.5px] text-white/90 hover:bg-white/[0.06]"
                  onClick={() => setMoreOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <ChangePasswordDialog open={passwordOpen} onClose={closePassword} />
      <aside
        className={cn(
          "no-print relative z-30 hidden h-full shrink-0 overflow-visible lg:block",
          collapsed ? "w-[60px]" : "w-[236px]",
        )}
      >
        {content}
      </aside>
      {sidebarOpen && (
        <div className="no-print fixed inset-x-0 bottom-0 top-11 z-50 flex lg:hidden">
          <div className="h-full w-[236px] max-w-[85vw]">{content}</div>
          <button
            type="button"
            aria-label="Cerrar menú"
            className="flex-1 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}
    </>
  );
}

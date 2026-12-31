"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, KeyRound, LogOut, MessageSquare, PanelLeftClose, PanelLeftOpen, UserRound, X } from "lucide-react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { AlexiaMark, Logo } from "@/components/brand/Logo";
import { navGroups, navGroupsOpenByDefault } from "@/components/shell/nav";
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

function initialsFrom(name?: string) {
  if (!name) return "AR";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "AR";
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
    askBarHidden,
    setAskBarHidden,
  } = useWorkspace();
  const [passwordOpen, setPasswordOpen] = useState(false);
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
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0A1428] text-white">

      {/* Brand header */}
      <div className="relative z-10 flex h-11 shrink-0 items-center justify-between px-4">
        <Link href="/inicio" className="flex items-center" aria-label="LexIA, inicio">
          <Logo compact={collapsed} force="dark" />
        </Link>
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
                  className="flex w-full items-center justify-between rounded-[8px] px-3 pb-1.5 pt-1 text-left font-display text-[12px] font-semibold text-white/50 transition hover:text-white/80 disabled:cursor-default disabled:hover:text-white/50"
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
                          "relative flex h-8 items-center gap-3 rounded-[8px] px-3 text-[14px] transition",
                          active
                            ? "bg-white/10 font-medium text-white before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-[#C2A15A]"
                            : "text-white/70 hover:bg-white/[0.06] hover:text-white",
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
      </nav>

      {/* Footer: user & public web / logout */}
      <div className="relative z-10 shrink-0 border-t border-white/10 px-4 py-4">
        {session && (
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#1B2F5B] font-display text-[12px] font-semibold text-white ring-1 ring-[#C2A15A]/70"
            >
              {initialsFrom(session.name)}
            </div>
            {expanded && (
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-bold text-white">{session.name}</p>
                <p className="truncate text-[12px] text-white/60">
                  {session.roleLabel} · {session.firm}
                </p>
              </div>
            )}
          </div>
        )}
        {expanded && session && (
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-white/60">
            <Link href="/perfil" aria-label="Mi perfil" aria-current={pathname === "/perfil" ? "page" : undefined} className="inline-flex items-center gap-1 transition hover:text-white">
              <UserRound size={16} strokeWidth={1.5} aria-hidden="true" />
              Mi perfil
            </Link>
            <button type="button" onClick={() => setPasswordOpen(true)} className="inline-flex items-center gap-1 transition hover:text-white">
              <KeyRound size={16} strokeWidth={1.5} />
              Cambiar contraseña
            </button>
            {askBarHidden && (
              <button type="button" onClick={() => setAskBarHidden(false)} className="inline-flex items-center gap-1 transition hover:text-white">
                <MessageSquare size={16} strokeWidth={1.5} />
                Mostrar barra de Alexia
              </button>
            )}
          </div>
        )}
        {expanded ? (
          <div className="mt-3.5 flex items-center justify-between pt-1 text-[12px] text-white/60">
            <Link href="/" className="transition hover:text-white">
              ← Web pública
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => router.replace("/login"));
              }}
              className="inline-flex items-center gap-1 transition hover:text-white"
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
            className="mt-3 flex w-full justify-center rounded-[8px] p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar sesión"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <ChangePasswordDialog open={passwordOpen} onClose={closePassword} />
      <aside
        className={cn(
          "no-print hidden shrink-0 lg:block lg:h-dvh",
          collapsed ? "w-[60px]" : "w-[236px]",
        )}
      >
        {content}
      </aside>
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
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

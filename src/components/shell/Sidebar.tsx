"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { KeyRound, LogOut, MessageSquare, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { AlexiaMark, Logo } from "@/components/brand/Logo";
import { navGroups } from "@/components/shell/nav";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canAccess } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";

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
    matters,
    activeMatterId,
    setActiveMatterId,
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
  const activeMatter = matters.find((m) => m.id === activeMatterId) ?? matters[0];
  const [pendingProposals, setPendingProposals] = useState(0);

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
    <div className="relative flex h-full flex-col overflow-hidden bg-[#120E1B] text-white">
      {/* Subtle warm/violet bottom ambient glow (v6 AGG) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full opacity-35 blur-3xl"
        style={{ background: "radial-gradient(circle, #7C4DF0 0%, #F49AB6 55%, transparent 75%)" }}
      />

      {/* Brand header */}
      <div className="relative z-10 flex h-[68px] shrink-0 items-center justify-between px-5">
        <Link href="/inicio" className="flex items-center" aria-label="LexIA, inicio">
          <Logo compact={collapsed} force="dark" />
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden rounded-[10px] p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-2" aria-label="Módulos de LexIA">
        {navGroups.map((group) => {
          const allowed = group.items.filter((item) => !session || canAccess(session.role, item.href));
          if (!allowed.length) return null;
          return (
            <div key={group.label} className="mb-4">
              {expanded && (
                <p className="px-3 pb-1.5 pt-1 font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/45">
                  {group.label}
                </p>
              )}
              <ul className="space-y-1">
                {allowed.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/inicio"
                      ? pathname === "/inicio" || pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const isAlexia = "isAlexia" in item && item.isAlexia;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-[13.5px] transition",
                          active
                            ? "border border-[#B98AF0]/30 bg-gradient-to-r from-[#7C4DF0]/25 via-[#251C33] to-[#251C33] font-medium text-white"
                            : "border border-transparent text-white/70 hover:bg-white/[0.06] hover:text-white",
                          collapsed && "justify-center px-2",
                        )}
                      >
                        {isAlexia ? (
                          <AlexiaMark size="xs" />
                        ) : (
                          <Icon size={15} className="shrink-0 opacity-85" />
                        )}
                        {expanded && <span className="truncate">{item.label}</span>}
                        {expanded && item.href === "/equipo-ia" && pendingProposals > 0 && (
                          <span className="ml-auto rounded-full bg-[#6D3BE6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {pendingProposals}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {/* Active matter card (v6 rounded dark card) */}
        {expanded && activeMatter && (
          <div className="mt-2 px-1">
            <p className="px-2 pb-2 font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/45">
              Caso abierto
            </p>
            <div className="rounded-[14px] border border-white/10 bg-[#1B1626]/90 p-3.5">
              <p className="text-[11px] text-white/55">{activeMatter.area}</p>
              <div className="mt-1">
                <CaseIdentity matter={activeMatter} dark compact />
              </div>
              <label className="mt-2.5 block">
                <span className="sr-only">Cambiar caso activo</span>
                <select
                  value={activeMatterId}
                  onChange={(event) => setActiveMatterId(event.target.value)}
                  className="w-full rounded-[10px] border border-white/15 bg-[#120E1B] px-2.5 py-1.5 text-[12px] text-white/90 outline-none focus:border-[#B98AF0]"
                >
                  {matters.map((matter) => (
                    <option key={matter.id} value={matter.id}>
                      {casePrimaryLabel(matter)} · {matter.representedParty}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </nav>

      {/* Footer: user & public web / logout */}
      <div className="relative z-10 shrink-0 border-t border-white/10 px-4 py-4">
        {session && (
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] font-display text-[12px] font-bold text-[#120E1B]"
              style={{ background: "linear-gradient(100deg, #FFC49A 0%, #F49AB6 48%, #B98AF0 100%)" }}
            >
              {initialsFrom(session.name)}
            </div>
            {expanded && (
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-bold text-white">{session.name}</p>
                <p className="truncate text-[11.5px] text-white/60">
                  {session.roleLabel} · {session.firm}
                </p>
              </div>
            )}
          </div>
        )}
        {expanded && session && (
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-white/60">
            <button type="button" onClick={() => setPasswordOpen(true)} className="inline-flex items-center gap-1 transition hover:text-white">
              <KeyRound size={13} />
              Cambiar contraseña
            </button>
            {askBarHidden && (
              <button type="button" onClick={() => setAskBarHidden(false)} className="inline-flex items-center gap-1 transition hover:text-white">
                <MessageSquare size={13} />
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
              <LogOut size={13} />
              Salir
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              void logout().then(() => router.replace("/login"));
            }}
            className="mt-3 flex w-full justify-center rounded-[10px] p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar sesión"
          >
            <LogOut size={15} />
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
          "no-print hidden shrink-0 lg:block",
          collapsed ? "w-16" : "w-[264px]",
        )}
      >
        {content}
      </aside>
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[268px] max-w-[85vw]">{content}</div>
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

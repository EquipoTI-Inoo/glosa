"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FilePenLine,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/store/workspace";

const modules = [
  { href: "/", label: "Chat y agente", icon: MessageSquare },
  { href: "/redactor", label: "Redactor", icon: FilePenLine },
  { href: "/revisor", label: "Revisor", icon: Scale },
  { href: "/jurisprudencia", label: "Jurisprudencia", icon: BookOpen },
];

export function Sidebar() {
  const pathname = usePathname();
  const {
    matters,
    conversations,
    activeMatterId,
    activeConversationId,
    setActiveMatterId,
    setActiveConversationId,
    sidebarOpen,
    collapsed,
    setSidebarOpen,
    setCollapsed,
    createConversation,
  } = useWorkspace();
  const expanded = !collapsed;

  const matterConversations = conversations.filter(
    (conversation) => conversation.matterId === activeMatterId,
  );

  return (
    <>
      <div
        className={cn(
          "no-print fixed inset-0 z-30 bg-ink/30 lg:hidden",
          sidebarOpen ? "block" : "hidden",
        )}
        onClick={() => setSidebarOpen(false)}
      />
      <aside
        className={cn(
          "no-print z-40 flex h-dvh w-[280px] shrink-0 flex-col border-r border-line bg-surface",
          "fixed inset-y-0 left-0 transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-[76px]" : "lg:w-[280px]",
        )}
        aria-label="Navegación del estudio"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-3">
          <Logo compact={collapsed} />
          <button
            type="button"
            className="rounded-md p-2 text-muted hover:bg-surface-2"
            onClick={() => {
              if (window.innerWidth < 1024) setSidebarOpen(false);
              else setCollapsed(!collapsed);
            }}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="border-b border-line p-2" aria-label="Módulos">
          {modules.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "mb-1 flex items-center gap-2 rounded-md px-2.5 py-2 text-sm",
                  active ? "bg-primary text-primary-fg" : "text-ink hover:bg-surface-2",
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
        </nav>

        <div className={cn("flex min-h-0 flex-1 flex-col", collapsed && "lg:hidden")}>
            <div className="px-3 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Asuntos
              </p>
              <ul className="mt-2 space-y-1">
                {matters.map((matter) => (
                  <li key={matter.id}>
                    <button
                      type="button"
                      onClick={() => setActiveMatterId(matter.id)}
                      className={cn(
                        "w-full rounded-md px-2 py-2 text-left text-sm",
                        matter.id === activeMatterId ? "bg-accent-soft" : "hover:bg-surface-2",
                      )}
                    >
                      <span className="block font-medium">{matter.code}</span>
                      <span className="block truncate text-xs text-muted">{matter.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3 flex min-h-0 flex-1 flex-col px-3 pb-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Conversaciones
                </p>
                <button
                  type="button"
                  className="text-xs text-accent hover:underline"
                  onClick={() => createConversation()}
                >
                  Nueva
                </button>
              </div>
              <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
                {matterConversations.map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      href="/"
                      onClick={() => setActiveConversationId(conversation.id)}
                      className={cn(
                        "block rounded-md px-2 py-2 text-sm",
                        conversation.id === activeConversationId
                          ? "bg-surface-2"
                          : "hover:bg-surface-2",
                      )}
                    >
                      <span className="block truncate">{conversation.title}</span>
                      <span className="text-[11px] text-muted">{conversation.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
        </div>

        <div className={cn("border-t border-line px-3 py-3 text-xs text-muted", collapsed && "lg:hidden")}>
            <p className="flex items-center gap-1">
              <Search size={12} /> Cmd/Ctrl+K
            </p>
            <p className="mt-1">Asociada demo · Lima</p>
        </div>
      </aside>
    </>
  );
}

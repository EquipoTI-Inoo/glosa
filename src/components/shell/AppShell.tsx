"use client";

import { useEffect, type ReactNode } from "react";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { brand } from "@/lib/brand";
import { OpsProvider } from "@/lib/store/ops";
import { useWorkspace, WorkspaceProvider } from "@/lib/store/workspace";

function ShellFrame({ children }: { children: ReactNode }) {
  const { collapsed, setCollapsed } = useWorkspace();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setCollapsed(!collapsed);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [collapsed, setCollapsed]);

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <p className="no-print border-b border-border bg-surface-2 px-4 py-1.5 text-[11px] text-ink-2">
          {brand.disclaimer}
        </p>
        <main id="contenido" className="min-h-0 min-w-0 flex-1 overflow-hidden">
          {children}
        </main>
      </div>
      <SourcePanel />
      <CommandPalette />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <OpsProvider>
        <ShellFrame>{children}</ShellFrame>
      </OpsProvider>
    </WorkspaceProvider>
  );
}

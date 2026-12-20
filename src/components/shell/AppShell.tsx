"use client";

import type { ReactNode } from "react";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { brand } from "@/lib/brand";
import { WorkspaceProvider } from "@/lib/store/workspace";

function ShellFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-ink">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <p className="no-print border-b border-line bg-accent-soft px-4 py-1.5 text-[11px] text-muted">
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
      <ShellFrame>{children}</ShellFrame>
    </WorkspaceProvider>
  );
}

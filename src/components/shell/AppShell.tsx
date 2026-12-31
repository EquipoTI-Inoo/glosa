"use client";

import type { ReactNode } from "react";
import { AlexiaPanel } from "@/components/alexia/AlexiaPanel";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { MatterRouteSync } from "@/components/shell/MatterRouteSync";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { TourProvider } from "@/components/tour/TourProvider";
import { OpsProvider } from "@/lib/store/ops";
import { WorkspaceProvider } from "@/lib/store/workspace";

function ShellMain({ children }: { children: ReactNode }) {
  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain focus:outline-none"
    >
      {children}
    </main>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <OpsProvider>
        <TourProvider>
        <a href="#contenido-principal" className="skip-link">
          Ir al contenido principal
        </a>
        <div className="app-shell flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
          <Topbar />
          <div className="flex min-h-0 min-w-0 flex-1">
            <Sidebar />
            <AlexiaPanel />
            <ShellMain>{children}</ShellMain>
          </div>
          <SourcePanel />
        </div>
        <MatterRouteSync />
        <CommandPalette />
        </TourProvider>
      </OpsProvider>
    </WorkspaceProvider>
  );
}

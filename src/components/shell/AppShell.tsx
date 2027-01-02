"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AlexiaPanel } from "@/components/alexia/AlexiaPanel";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { MatterRouteSync } from "@/components/shell/MatterRouteSync";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { TourProvider } from "@/components/tour/TourProvider";
import { OpsProvider } from "@/lib/store/ops";
import { shouldHideAskBar } from "@/lib/alexia/suggestions";
import { cn } from "@/lib/cn";
import { useWorkspace, WorkspaceProvider } from "@/lib/store/workspace";

function ShellMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { alexiaOpen, alexiaLayout } = useWorkspace();
  // Deja sitio a la barra flotante para que no tape el final de la página.
  const pill = alexiaLayout === "flotante" && !alexiaOpen && !shouldHideAskBar(pathname);
  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className={cn("min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain focus:outline-none", pill && "pb-20")}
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
        <div className="app-shell flex h-dvh w-full flex-col overflow-hidden bg-[#0A1428] text-foreground">
          <Topbar />
          <div className="flex min-h-0 min-w-0 flex-1">
            <Sidebar />
            <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden bg-background lg:rounded-tl-[16px]">
              <AlexiaPanel />
              <ShellMain>{children}</ShellMain>
            </div>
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

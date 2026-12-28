"use client";

import type { ReactNode } from "react";
import { AlexiaAskBar } from "@/components/alexia/AlexiaAskBar";
import { AlexiaDrawer } from "@/components/alexia/AlexiaDrawer";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { OpsProvider } from "@/lib/store/ops";
import { WorkspaceProvider } from "@/lib/store/workspace";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <OpsProvider>
        <a href="#contenido-principal" className="skip-link">
          Ir al contenido principal
        </a>
        <div className="flex min-h-dvh w-full overflow-x-hidden bg-background text-foreground">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            {/* pb-24: reserva el alto de la barra fija de Alexia para que no tape contenido. */}
            <main id="contenido-principal" className="min-w-0 flex-1 pb-24">
              {children}
            </main>
          </div>
          <SourcePanel />
        </div>
        <AlexiaAskBar />
        <AlexiaDrawer />
        <CommandPalette />
      </OpsProvider>
    </WorkspaceProvider>
  );
}

"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AlexiaAskBar } from "@/components/alexia/AlexiaAskBar";
import { AlexiaDrawer } from "@/components/alexia/AlexiaDrawer";
import { AlexiaFab } from "@/components/alexia/AlexiaFab";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { MatterRouteSync } from "@/components/shell/MatterRouteSync";
import { Sidebar } from "@/components/shell/Sidebar";
import { SourcePanel } from "@/components/shell/SourcePanel";
import { Topbar } from "@/components/shell/Topbar";
import { TourProvider } from "@/components/tour/TourProvider";
import { shouldHideAskBar } from "@/lib/alexia/suggestions";
import { cn } from "@/lib/cn";
import { OpsProvider } from "@/lib/store/ops";
import { WorkspaceProvider, useWorkspace } from "@/lib/store/workspace";

function ShellMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { askBarHidden, alexiaOpen } = useWorkspace();
  const askBarVisible = !askBarHidden && !shouldHideAskBar(pathname);
  const fabVisible = askBarHidden && !alexiaOpen && !pathname.startsWith("/chat");
  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className={cn(
        // Único contenedor con scroll vertical de la app (ver comentario en AppShell).
        "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain focus:outline-none",
        // Reserva el alto de la barra fija de Alexia (y el área segura del móvil) para que no tape contenido ni botones.
        askBarVisible && "pb-36 lg:pb-32",
        // El botón flotante de Alexia minimizada ocupa la esquina inferior derecha.
        fabVisible && "pb-24",
      )}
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
        {/*
          Shell de altura fija (h-dvh + overflow-hidden): el documento nunca hace scroll.
          Antes el <body> crecía con el contenido (p. ej. la lista virtual de Fuentes medía
          2,295 × 56 px) y la barra lateral se desplazaba o "saltaba" cuando un filtro o
          dropdown cambiaba el alto de la vista. Ahora solo <main> desplaza su contenido.
        */}
        <div className="app-shell flex h-dvh w-full overflow-hidden bg-background text-foreground">
          <Sidebar />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <Topbar />
            <ShellMain>{children}</ShellMain>
          </div>
          <SourcePanel />
        </div>
        <AlexiaAskBar />
        <AlexiaFab />
        <AlexiaDrawer />
        <MatterRouteSync />
        <CommandPalette />
        </TourProvider>
      </OpsProvider>
    </WorkspaceProvider>
  );
}

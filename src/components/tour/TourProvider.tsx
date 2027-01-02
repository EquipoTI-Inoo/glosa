"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/store/workspace";
import {
  WELCOME_ID,
  autoTourFor,
  emptyTourState,
  getTour,
  moduleForPath,
  normalizeTourState,
  resolveSteps,
  type TourState,
  type TourStatus,
} from "@/lib/tour/tours";
import { TourOverlay, anyDialogOpen, selectorsVisible, type ActiveTour } from "@/components/tour/TourOverlay";

type TourContextValue = {
  /** Abre un recorrido manualmente (botón «?», Mi perfil). */
  startTour: (id: string) => void;
  /** Recorrido de la pantalla actual (o la bienvenida si no tiene). */
  startCurrent: () => void;
  reset: (scope: "welcome" | "modules" | "all") => Promise<void>;
  state: TourState | null;
  active: boolean;
};

const TourContext = createContext<TourContextValue | null>(null);

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour debe usarse dentro de TourProvider");
  return ctx;
}

async function api(method: "GET" | "PATCH", body?: unknown): Promise<TourState | null> {
  try {
    const res = await fetch("/api/profile/tour", {
      method,
      credentials: "include",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { state?: unknown };
    return normalizeTourState(data.state);
  } catch {
    return null;
  }
}

export function TourProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarOpen, setSidebarOpen, setAlexiaOpen } = useWorkspace();
  const [tourState, setTourState] = useState<TourState | null>(null);
  const [active, setActive] = useState<ActiveTour | null>(null);
  const stateRef = useRef<TourState | null>(null);
  const activeRef = useRef<ActiveTour | null>(null);
  // Tras reiniciar los consejos, no se relanzan hasta cambiar de pantalla.
  const suppressAuto = useRef(false);
  const pendingWelcome = useRef(false);
  useEffect(() => {
    stateRef.current = tourState;
  }, [tourState]);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    let cancelled = false;
    void api("GET").then((state) => {
      if (!cancelled) setTourState(state ?? emptyTourState());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const open = useCallback((id: string, manual: boolean) => {
    const def = getTour(id);
    if (!def) return;
    const steps = resolveSteps(def.steps, selectorsVisible);
    if (!steps.length) return;
    setActive({ id, steps, index: 0, manual });
  }, []);

  const persist = useCallback(async (body: unknown) => {
    const next = await api("PATCH", body);
    if (next) setTourState(next);
  }, []);

  const close = useCallback(
    (status: TourStatus) => {
      const current = activeRef.current;
      setActive(null);
      if (!current) return;
      // Optimista: no volver a abrir aunque falle la red.
      const prev = stateRef.current ?? emptyTourState();
      const optimistic: TourState = { ...prev, modules: { ...prev.modules } };
      if (current.id === WELCOME_ID) optimistic.welcome = status;
      else optimistic.modules[current.id] = status;
      setTourState(optimistic);
      void persist({ tour: current.id, status });
    },
    [persist],
  );

  // Apertura automática: bienvenida en el primer inicio de sesión, luego el módulo.
  useEffect(() => {
    if (!tourState || active) return;
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      if (activeRef.current) return;
      const state = stateRef.current;
      if (!state) return;
      const id = suppressAuto.current ? null : autoTourFor(state, pathname);
      if (!id) return;
      if (anyDialogOpen()) {
        if (tries++ < 20) timer = window.setTimeout(attempt, 700);
        return;
      }
      // Espera a que la pantalla tenga contenido.
      const main = document.getElementById("contenido-principal");
      if ((!main || main.querySelectorAll("h1, h2").length === 0) && tries++ < 12) {
        timer = window.setTimeout(attempt, 400);
        return;
      }
      open(id, false);
    };
    timer = window.setTimeout(attempt, 900);
    return () => window.clearTimeout(timer);
  }, [tourState, pathname, active, open]);

  useEffect(() => {
    suppressAuto.current = false;
  }, [pathname]);

  // Si cambia la ruta con un recorrido automático abierto, se cierra sin marcarlo.
  const pathAtOpen = useRef(pathname);
  useEffect(() => {
    if (active && pathAtOpen.current !== pathname && !active.manual) setActive(null);
    if (!active) pathAtOpen.current = pathname;
  }, [pathname, active]);

  const startTour = useCallback(
    (id: string) => {
      setActive(null);
      // El recorrido se pausa con el panel abierto: si se pide a mano, se cierra primero.
      setAlexiaOpen(false);
      if (id === WELCOME_ID && !pathname.startsWith("/inicio")) {
        pendingWelcome.current = true;
        suppressAuto.current = true;
        router.push("/inicio");
        return;
      }
      open(id, true);
    },
    [open, pathname, router, setAlexiaOpen],
  );

  // Bienvenida pedida desde Mi perfil: se abre al llegar a Inicio.
  useEffect(() => {
    if (!pendingWelcome.current || !pathname.startsWith("/inicio")) return;
    const t = window.setTimeout(() => {
      pendingWelcome.current = false;
      open(WELCOME_ID, true);
    }, 900);
    return () => window.clearTimeout(t);
  }, [pathname, open]);

  const startCurrent = useCallback(() => {
    const mod = moduleForPath(pathname);
    setAlexiaOpen(false);
    open(mod ?? WELCOME_ID, true);
  }, [open, pathname, setAlexiaOpen]);

  const reset = useCallback(
    async (scope: "welcome" | "modules" | "all") => {
      if (scope !== "welcome") suppressAuto.current = true;
      setActive(null);
      await persist({ reset: scope });
    },
    [persist],
  );

  const value = useMemo<TourContextValue>(
    () => ({ startTour, startCurrent, reset, state: tourState, active: Boolean(active) }),
    [startTour, startCurrent, reset, tourState, active],
  );

  const sidebarOpenedByTour = useRef(false);
  const activeStep = active ? active.steps[active.index] : null;
  const stepWantsSidebar = Boolean(
    activeStep?.targets?.some((sel) => sel.includes("Módulos de LexIA") || sel.includes('a[aria-label="Mi perfil"]')),
  );
  useEffect(() => {
    if (!active) {
      if (sidebarOpenedByTour.current) {
        sidebarOpenedByTour.current = false;
        setSidebarOpen(false);
      }
      return;
    }
    if (window.innerWidth >= 1024) return;
    if (stepWantsSidebar && !sidebarOpen) {
      sidebarOpenedByTour.current = true;
      setSidebarOpen(true);
    } else if (!stepWantsSidebar && sidebarOpenedByTour.current) {
      sidebarOpenedByTour.current = false;
      setSidebarOpen(false);
    }
  }, [active, stepWantsSidebar, sidebarOpen, setSidebarOpen]);

  return (
    <TourContext.Provider value={value}>
      {children}
      {active && (
        <TourOverlay
          active={active}
          onIndex={(index) => setActive((prev) => (prev ? { ...prev, index } : prev))}
          onFinish={() => close("completed")}
          onSkip={() => close("skipped")}
        />
      )}
    </TourContext.Provider>
  );
}

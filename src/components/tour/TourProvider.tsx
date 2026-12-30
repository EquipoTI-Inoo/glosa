"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { useWorkspace } from "@/lib/store/workspace";
import {
  WELCOME_ID,
  autoTourFor,
  emptyTourState,
  getTour,
  moduleForPath,
  normalizeTourState,
  progressLabel,
  resolveSteps,
  type TourState,
  type TourStatus,
  type TourStep,
} from "@/lib/tour/tours";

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

function isVisible(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === "hidden" || style.display === "none") return false;
  // Fuera del viewport horizontal (p. ej. panel cerrado).
  if (rect.right <= 0 || rect.left >= window.innerWidth) return false;
  return true;
}

function findTarget(selectors: string[] | undefined): HTMLElement | null {
  if (!selectors) return null;
  for (const selector of selectors) {
    for (const el of Array.from(document.querySelectorAll(selector))) {
      if (isVisible(el)) return el;
    }
  }
  return null;
}

function selectorsVisible(selectors: string[]) {
  return findTarget(selectors) !== null;
}

function anyDialogOpen() {
  return Array.from(document.querySelectorAll('[aria-modal="true"], dialog[open]')).some(
    (el) => !el.closest("[data-tour-root]") && isVisible(el),
  );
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

type Active = { id: string; steps: TourStep[]; index: number; manual: boolean };

export function TourProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [tourState, setTourState] = useState<TourState | null>(null);
  const [active, setActive] = useState<Active | null>(null);
  const stateRef = useRef<TourState | null>(null);
  const activeRef = useRef<Active | null>(null);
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
      if (id === WELCOME_ID && !pathname.startsWith("/inicio")) {
        pendingWelcome.current = true;
        suppressAuto.current = true;
        router.push("/inicio");
        return;
      }
      open(id, true);
    },
    [open, pathname, router],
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
    open(mod ?? WELCOME_ID, true);
  }, [open, pathname]);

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

  const { sidebarOpen, setSidebarOpen } = useWorkspace();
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

type Rect = { top: number; left: number; width: number; height: number };

function TourOverlay({
  active,
  onIndex,
  onFinish,
  onSkip,
}: {
  active: Active;
  onIndex: (index: number) => void;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const step = active.steps[active.index];
  const total = active.steps.length;
  const isLast = active.index === total - 1;
  const [rect, setRect] = useState<Rect | null>(null);
  const [mobile, setMobile] = useState(false);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = "lexia-tour-titulo";
  const bodyId = "lexia-tour-texto";

  // Mide el objetivo del paso y lo trae a la vista.
  useEffect(() => {
    const target = findTarget(step?.targets);
    if (target) target.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
    const measure = () => {
      const el = findTarget(step?.targets);
      setMobile(window.innerWidth < 640);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 6;
      setRect({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 });
    };
    const t = window.setTimeout(measure, target ? 60 : 0);
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(t);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      previousFocus.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [active.index]);

  const next = useCallback(() => {
    if (isLast) onFinish();
    else onIndex(active.index + 1);
  }, [isLast, onFinish, onIndex, active.index]);
  const prev = useCallback(() => {
    if (active.index > 0) onIndex(active.index - 1);
  }, [active.index, onIndex]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onSkip();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
        return;
      }
      if (event.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [next, prev, onSkip]);

  if (!step) return null;

  // Posición del globo en escritorio: debajo, arriba, derecha o izquierda del objetivo, sin taparlo.
  const balloonW = 360;
  let style: CSSProperties = {};
  if (!mobile) {
    if (!rect) {
      style = { top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: balloonW };
    } else {
      const gap = 14;
      const estH = 250;
      const vw = viewport.w;
      const vh = viewport.h;
      const clampX = (x: number) => Math.min(Math.max(12, x), vw - balloonW - 12);
      const clampY = (y: number) => Math.min(Math.max(12, y), Math.max(12, vh - estH - 12));
      const candidates = [
        { left: clampX(rect.left), top: rect.top + rect.height + gap },
        { left: clampX(rect.left), top: rect.top - estH - gap },
        { left: rect.left + rect.width + gap, top: clampY(rect.top) },
        { left: rect.left - balloonW - gap, top: clampY(rect.top) },
        { left: clampX(rect.left + rect.width - balloonW), top: rect.top + rect.height + gap },
        { left: clampX(rect.left + rect.width - balloonW), top: rect.top - estH - gap },
      ];
      const fits = (c: { left: number; top: number }) =>
        c.left >= 12 && c.top >= 12 && c.left + balloonW <= vw - 12 && c.top + estH <= vh - 12;
      const overlaps = (c: { left: number; top: number }) =>
        c.left < rect.left + rect.width && c.left + balloonW > rect.left && c.top < rect.top + rect.height && c.top + estH > rect.top;
      const pick = candidates.find((c) => fits(c) && !overlaps(c)) ?? { left: vw - balloonW - 16, top: vh - estH - 16 };
      style = { top: pick.top, left: pick.left, width: balloonW };
    }
  }

  const welcome = active.id === WELCOME_ID;

  return (
    <div data-tour-root className="fixed inset-0 z-[100]">
      <style>{"@media (prefers-reduced-motion: no-preference){.tour-spotlight{transition:top .18s ease,left .18s ease,width .18s ease,height .18s ease}}"}</style>
      {/* Capa que bloquea la interacción con la página mientras dura el recorrido. */}
      <div className="absolute inset-0" aria-hidden="true" onClick={(e) => e.stopPropagation()} />
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[12px] tour-spotlight"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(10, 20, 40, 0.58), 0 0 0 2px #C2A15A",
          }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[#0A1428]/58" style={{ background: "rgba(10,20,40,0.58)" }} />
      )}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className={
          mobile
            ? "fixed inset-x-0 bottom-0 max-h-[70dvh] overflow-y-auto rounded-t-[18px] border-t border-border bg-card p-4 pb-[max(16px,env(safe-area-inset-bottom))] text-ink shadow-2xl"
            : "fixed rounded-[14px] border border-border bg-card p-4 text-ink shadow-2xl"
        }
        style={style}
      >
        <div className="flex items-start gap-3">
          <AlexiaAvatar size="md" label="" />
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#7A5C1E] dark:text-[#C2A15A]">
              {welcome ? "Alexia · Recorrido" : "Alexia · Consejo"}
            </p>
            <h2 id={titleId} className="mt-0.5 font-display text-[16px] font-bold leading-snug text-ink">
              {step.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Cerrar recorrido"
            className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-surface-2 hover:text-ink"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p id={bodyId} className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
          {step.body}
        </p>
        <p className="sr-only" aria-live="polite">
          {step.title}. Paso {progressLabel(active.index, total)}.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <span className="text-[12px] tabular-nums text-ink-3" aria-hidden="true">
            {progressLabel(active.index, total)}
          </span>
          <div className="ml-1 flex gap-1" aria-hidden="true">
            {active.steps.map((s, i) => (
              <span
                key={s.id}
                className={i === active.index ? "h-1.5 w-4 rounded-full bg-[#1B2F5B] dark:bg-[#C2A15A]" : "h-1.5 w-1.5 rounded-full bg-border-strong"}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="ml-auto rounded-[8px] px-2 py-1.5 text-[12.5px] text-ink-2 underline-offset-2 hover:text-ink hover:underline"
          >
            Saltar recorrido
          </button>
        </div>
        <div className="mt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={prev}
            disabled={active.index === 0}
            className="inline-flex items-center justify-center rounded-[10px] border border-border bg-card px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-2 disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            ref={nextRef}
            type="button"
            onClick={next}
            className="inline-flex items-center justify-center rounded-[10px] bg-[#1B2F5B] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0F1E3D]"
          >
            {isLast ? "Terminar" : "Siguiente"}
          </button>
        </div>
      </div>
    </div>
  );
}

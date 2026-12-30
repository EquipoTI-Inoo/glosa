"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import { AlexiaAvatar } from "@/components/alexia/AlexiaAvatar";
import { useWorkspace } from "@/lib/store/workspace";
import { WELCOME_ID, progressLabel, type TourStep } from "@/lib/tour/tours";
import {
  easeOutCubic,
  isTourShortcut,
  lerpRect,
  placeCard,
  prefersReducedMotion,
  springStep,
  type Rect,
} from "@/lib/tour/motion";
import { TYPE_MS, isTypingComplete, lookToward, speakingMood, spokenText, typedSlice } from "@/lib/tour/speech";

export type ActiveTour = { id: string; steps: TourStep[]; index: number; manual: boolean };

function isVisible(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === "hidden" || style.display === "none") return false;
  if (rect.right <= 0 || rect.left >= window.innerWidth) return false;
  return true;
}

export function findTarget(selectors: string[] | undefined): HTMLElement | null {
  if (!selectors) return null;
  for (const selector of selectors) {
    for (const el of Array.from(document.querySelectorAll(selector))) {
      if (isVisible(el)) return el;
    }
  }
  return null;
}

export function selectorsVisible(selectors: string[]) {
  return findTarget(selectors) !== null;
}

export function anyDialogOpen() {
  return Array.from(document.querySelectorAll('[aria-modal="true"], dialog[open]')).some(
    (el) => !el.closest("[data-tour-root]") && isVisible(el),
  );
}

function measureTarget(step: TourStep | undefined): Rect | null {
  const el = findTarget(step?.targets);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const pad = 6;
  return { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
}

export function TourOverlay({
  active,
  onIndex,
  onFinish,
  onSkip,
}: {
  active: ActiveTour;
  onIndex: (index: number) => void;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const step = active.steps[active.index];
  const total = active.steps.length;
  const isLast = active.index === total - 1;
  const { commandOpen, alexiaOpen } = useWorkspace();
  const paused = commandOpen || alexiaOpen;
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [spot, setSpot] = useState<Rect | null>(null);
  const [mobile, setMobile] = useState(false);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const [cardSize, setCardSize] = useState({ w: 420, h: 250 });
  const [cardPos, setCardPos] = useState({ top: 24, left: 24 });
  const [hoverHappy, setHoverHappy] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [typed, setTyped] = useState(0);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLSpanElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const spotRef = useRef<Rect | null>(null);
  const cardMotion = useRef({ x: 24, y: 24, vx: 0, vy: 0 });
  const typedRef = useRef(0);
  const titleId = "lexia-tour-titulo";
  const bodyId = "lexia-tour-texto";
  const reduce = prefersReducedMotion();
  const line = step ? spokenText(step, celebrating) : "";
  const typing = !reduce && !isTypingComplete(line, typed);

  const finishTyping = useCallback(() => {
    typedRef.current = line.length;
    setTyped(line.length);
  }, [line.length]);

  useEffect(() => {
    typedRef.current = reduce ? line.length : 0;
    const frame = requestAnimationFrame(() => setTyped(typedRef.current));
    if (reduce || !line) return () => cancelAnimationFrame(frame);
    const timer = window.setInterval(() => {
      typedRef.current = Math.min(line.length, typedRef.current + 1);
      setTyped(typedRef.current);
      if (typedRef.current >= line.length) window.clearInterval(timer);
    }, TYPE_MS);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [line, reduce, active.index, celebrating]);

  useEffect(() => {
    const target = findTarget(step?.targets);
    if (target) {
      target.scrollIntoView({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
    const measure = () => {
      setMobile(window.innerWidth < 640);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setTargetRect(measureTarget(step));
    };
    const t = window.setTimeout(measure, target ? 80 : 0);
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
  }, [step, reduce]);

  useEffect(() => {
    let frame = 0;
    let start = 0;
    const from = spotRef.current ?? targetRect;
    const tick = (now: number) => {
      if (reduce || !from || !targetRect) {
        spotRef.current = targetRect;
        setSpot(targetRect);
        return;
      }
      if (!start) start = now;
      const t = easeOutCubic(Math.min(1, (now - start) / 420));
      const next = lerpRect(from, targetRect, t);
      spotRef.current = next;
      setSpot(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [targetRect, reduce]);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    const update = () => {
      const box = node.getBoundingClientRect();
      setCardSize({ w: box.width, h: box.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [step, mobile, typed, celebrating]);

  const mobileTop = Boolean(mobile && spot && spot.top + spot.height / 2 > viewport.h * 0.55);
  const desired = mobile
    ? { top: mobileTop ? 12 : Math.max(12, viewport.h - cardSize.h), left: 0 }
    : placeCard(spot, viewport, { w: Math.min(cardSize.w, viewport.w - 24), h: cardSize.h });

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (reduce || mobile) {
        cardMotion.current = { x: desired.left, y: desired.top, vx: 0, vy: 0 };
        setCardPos({ left: desired.left, top: desired.top });
        return;
      }
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const x = springStep(cardMotion.current.x, cardMotion.current.vx, desired.left, dt);
      const y = springStep(cardMotion.current.y, cardMotion.current.vy, desired.top, dt);
      cardMotion.current = { x: x.pos, y: y.pos, vx: x.vel, vy: y.vel };
      setCardPos({ left: x.pos, top: y.pos });
      if (Math.abs(x.pos - desired.left) > 0.3 || Math.abs(y.pos - desired.top) > 0.3 || Math.abs(x.vel) > 0.3 || Math.abs(y.vel) > 0.3) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [desired.left, desired.top, mobile, reduce]);

  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      previousFocus.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (!paused) nextRef.current?.focus({ preventScroll: true });
  }, [active.index, paused]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const box = avatarRef.current?.getBoundingClientRect();
      setLook(
        lookToward(
          box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: cardPos.left, y: cardPos.top },
          targetRect ? { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 } : null,
        ),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [cardPos.left, cardPos.top, targetRect, active.index]);

  const advance = useCallback(() => {
    if (celebrating) return;
    if (isLast) {
      setCelebrating(true);
      window.setTimeout(() => onFinish(), reduce ? 0 : 900);
      return;
    }
    onIndex(active.index + 1);
  }, [celebrating, isLast, onFinish, onIndex, active.index, reduce]);

  const next = useCallback(() => {
    if (celebrating) return;
    if (!isTypingComplete(line, typedRef.current)) {
      finishTyping();
      return;
    }
    advance();
  }, [celebrating, line, finishTyping, advance]);

  const prev = useCallback(() => {
    if (active.index > 0) onIndex(active.index - 1);
  }, [active.index, onIndex]);

  const jump = useCallback(
    (index: number) => {
      if (index === active.index) return;
      onIndex(index);
    },
    [active.index, onIndex],
  );

  useEffect(() => {
    if (!step?.action || paused) return;
    const done = () => {
      window.setTimeout(() => {
        finishTyping();
        advance();
      }, reduce ? 0 : 280);
    };
    const onClick = (event: MouseEvent) => {
      const target = findTarget(step.targets);
      if (!target || !(event.target instanceof Node) || !target.contains(event.target)) return;
      if (target.closest("a") || target.tagName === "A") return;
      done();
    };
    const onKey = (event: KeyboardEvent) => {
      if (step.action?.shortcut && isTourShortcut(event, step.action.shortcut)) done();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [step, paused, advance, finishTyping, reduce]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (paused) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onSkip();
        return;
      }
      if (event.key === "ArrowRight" || event.key === "Enter") {
        if (event.key === "Enter" && event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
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
  }, [next, prev, onSkip, paused]);

  if (!step) return null;
  if (paused) return null;

  const welcome = active.id === WELCOME_ID;
  const interact = Boolean(step.action && targetRect);
  const greeting = welcome && active.index === 0;
  const avatarMood = speakingMood({
    celebrating,
    greeting,
    typing,
    hasTarget: Boolean(targetRect),
    hover: hoverHappy,
  });
  const cardStyle: CSSProperties = mobile
    ? { transform: "translate3d(0,0,0)" }
    : { width: 440, transform: `translate3d(${cardPos.left}px, ${cardPos.top}px, 0)` };
  const visible = typedSlice(line, typed);

  return (
    <div data-tour-root className="fixed inset-0 z-[100]">
      {interact && targetRect ? (
        <>
          <div className="fixed inset-x-0 top-0" style={{ height: Math.max(0, targetRect.top) }} aria-hidden="true" />
          <div className="fixed inset-x-0 bottom-0" style={{ top: targetRect.top + targetRect.height }} aria-hidden="true" />
          <div
            className="fixed"
            style={{ top: targetRect.top, left: 0, width: Math.max(0, targetRect.left), height: targetRect.height }}
            aria-hidden="true"
          />
          <div
            className="fixed"
            style={{
              top: targetRect.top,
              left: targetRect.left + targetRect.width,
              right: 0,
              height: targetRect.height,
            }}
            aria-hidden="true"
          />
        </>
      ) : (
        <div className="absolute inset-0" aria-hidden="true" onClick={(e) => e.stopPropagation()} />
      )}

      {spot ? (
        <div
          aria-hidden="true"
          className="tour-spotlight pointer-events-none fixed left-0 top-0 rounded-[12px]"
          style={{
            width: spot.width,
            height: spot.height,
            transform: `translate3d(${spot.left}px, ${spot.top}px, 0)`,
            boxShadow: "0 0 0 9999px rgba(10, 20, 40, 0.58), 0 0 0 2px #C2A15A",
          }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0" style={{ background: "rgba(10,20,40,0.58)" }} />
      )}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className={
          mobile
            ? mobileTop
              ? "tour-card fixed inset-x-0 top-0 max-h-[74dvh] overflow-y-auto overflow-x-hidden rounded-b-[18px] border-b border-border bg-card/95 p-3 pt-[max(12px,env(safe-area-inset-top))] text-ink shadow-2xl"
              : "tour-card fixed inset-x-0 bottom-0 max-h-[74dvh] overflow-y-auto overflow-x-hidden rounded-t-[18px] border-t border-border bg-card/95 p-3 pb-[max(56px,env(safe-area-inset-bottom))] text-ink shadow-2xl"
            : "tour-card fixed left-0 top-0 max-w-[calc(100vw-24px)] bg-transparent text-ink"
        }
        style={cardStyle}
      >
        <div className="flex items-end gap-2">
          <span
            ref={avatarRef}
            className="mb-2 inline-flex shrink-0"
            onMouseEnter={() => setHoverHappy(true)}
            onMouseLeave={() => setHoverHappy(false)}
          >
            <AlexiaAvatar size={mobile ? "lg" : "xl"} mood={avatarMood} look={avatarMood === "curious" ? look : undefined} label="" />
          </span>
          <div
            className="tour-speech relative min-w-0 flex-1 rounded-[16px] border border-border bg-card p-3.5 shadow-2xl"
            onClick={() => {
              if (typing) finishTyping();
            }}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-ink-3">{welcome ? "Alexia" : "Consejo de Alexia"}</p>
                <h2 id={titleId} className="mt-0.5 font-display text-[16px] font-bold leading-snug text-ink">
                  {celebrating ? "Listo" : step.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onSkip}
                aria-label="Cerrar recorrido"
                className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <p id={bodyId} className="mt-2 min-h-[2.6em] text-[13.5px] leading-relaxed text-ink-2">
              <span aria-hidden="true">{visible}</span>
              {typing && <span className="tour-caret" aria-hidden="true" />}
              <span className="sr-only">{line}</span>
            </p>
            {step.action && !celebrating && !typing && (
              <p className="mt-2 text-[12.5px] font-medium text-[#1B2F5B] dark:text-[#C2A15A]">{step.action.hint}</p>
            )}
            <p className="sr-only" aria-live="polite">
              {celebrating ? "Recorrido terminado." : `${step.title}. ${line} Paso ${progressLabel(active.index, total)}.`}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-[12px] tabular-nums text-ink-3" aria-hidden="true">
                {progressLabel(active.index, total)}
              </span>
              <div className="ml-1 flex flex-wrap gap-1" role="tablist" aria-label="Pasos del recorrido">
                {active.steps.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={i === active.index}
                    aria-label={`Ir al paso ${i + 1}: ${item.title}`}
                    onClick={() => jump(i)}
                    className={
                      i === active.index
                        ? "h-2 w-5 rounded-full bg-[#1B2F5B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E] dark:bg-[#C2A15A]"
                        : "h-2 w-2 rounded-full bg-border-strong hover:bg-[#1B2F5B]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E]"
                    }
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={onSkip}
                className="ml-auto rounded-[8px] px-2 py-1.5 text-[12.5px] text-ink-2 underline-offset-2 hover:text-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E]"
              >
                Saltar
              </button>
            </div>
            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={prev}
                disabled={active.index === 0 || celebrating}
                className="inline-flex items-center justify-center rounded-[10px] border border-border bg-card px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E] disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                ref={nextRef}
                type="button"
                onClick={next}
                disabled={celebrating}
                className="inline-flex items-center justify-center rounded-[10px] bg-[#1B2F5B] px-4 py-2 text-sm font-medium text-white hover:bg-[#2A4478] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5C1E] disabled:opacity-70"
              >
                {typing ? "Mostrar" : isLast ? "Terminar" : "Siguiente"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

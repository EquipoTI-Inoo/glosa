"use client";

import { useEffect, useRef, useState } from "react";
import { AgentsPanel } from "@/components/public/mockups/panels";
import { useInView, useReducedMotion } from "@/components/public/hooks";

/** Constructor de agentes que avanza solo por los 7 pasos mientras está visible. */
export function AgentStepper() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!inView || reduced || manual) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % 7), 2600);
    return () => window.clearTimeout(t);
  }, [inView, reduced, manual, step]);

  return (
    <div ref={ref} className="h-[430px] sm:h-[400px]">
      <AgentsPanel
        step={step}
        onStep={(n) => {
          setManual(true);
          setStep(n);
        }}
      />
    </div>
  );
}

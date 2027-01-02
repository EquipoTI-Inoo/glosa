"use client";

import { AgentsPanel, AlexiaPanel, DeadlinesPanel, DocumentalPanel, DrafterPanel, JurisPanel, ReviewerPanel } from "@/components/public/mockups/panels";
import type { MockupKey } from "@/lib/public/features";

const MAP = {
  alexia: AlexiaPanel,
  revisor: ReviewerPanel,
  redactor: DrafterPanel,
  equipo: AgentsPanel,
  plazos: DeadlinesPanel,
  jurisprudencia: JurisPanel,
  documental: DocumentalPanel,
} as const;

export function FeatureMockup({ kind, className = "h-[480px] sm:h-[400px] lg:h-[490px]" }: { kind: MockupKey; className?: string }) {
  const Panel = MAP[kind];
  return (
    <div className={className}>
      <Panel />
    </div>
  );
}

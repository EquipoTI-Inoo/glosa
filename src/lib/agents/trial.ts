/**
 * Ensayo de un agente antes de activarlo (port de app/Modules/Ai/Trial.php de Nortia ERP):
 * con los datos reales del estudio y sin cambiar nada.
 *
 * - preview («Ver qué encontraría»): cuenta y muestra lo que vería cada consulta. Sin IA.
 * - trial («Ensayar su trabajo»): el agente hace una ronda de solo lectura con Claude y
 *   devuelve su traza y las propuestas que haría. No crea propuestas, no registra runs
 *   ni consume su límite diario. Sin proveedor de IA, usa las reglas locales (modo demo).
 */

import type { DataStore } from "@/lib/db/types";
import { RateLimiter } from "@/lib/auth/rate-limit";
import { resolveLlmProvider } from "@/lib/llm/config";
import { estimateCostUsd } from "@/lib/llm/anthropic";
import {
  ACTION_TOOLS,
  READ_TOOLS,
  TIERS,
  appliesAlone,
  readsOf,
  type ReadTool,
  type StudioModule,
} from "@/lib/agents/studio";
import {
  contextFindings,
  gatherAgentContext,
  modelFor,
  planAgentWork,
  proposalStep,
  type AgentDraftSpec,
} from "@/lib/agents/engine";
import type { AgentActionType, AgentRecord, AgentSourceRecord, AgentTraceStep } from "@/lib/agents/types";

export type PreviewItem = {
  tool: ReadTool;
  title: string;
  module: StudioModule;
  /** Total de registros que puede ver. */
  count: number;
  /** De esos, cuántos le importan hoy según su misión típica. */
  relevant: number;
  relevantLabel: string;
  sample: string[];
};

export type PreviewResult = { mode: "preview"; today: string; items: PreviewItem[] };

export type TrialProposal = {
  title: string;
  description: string;
  actionType: AgentActionType;
  actionTitle: string;
  caseLabel: string | null;
  sensitive: boolean;
  /** Con esta autonomía la acción se aplicaría sola (sin pasar por Propuestas). */
  alone: boolean;
};

export type TrialResult = {
  mode: "trial";
  today: string;
  /** true si no hubo IA y se usaron las reglas locales. */
  demo: boolean;
  notice: string | null;
  model: string | null;
  tierLabel: string;
  summary: string;
  trace: AgentTraceStep[];
  proposals: TrialProposal[];
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
};

/** Cada ensayo con IA gasta tokens: hasta 10 por persona cada 10 minutos (una sola instancia). */
export const trialLimiter = new RateLimiter(10, 10 * 60 * 1000);

const SAMPLE = 3;
const cut = (text: string, max = 70) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** «Ver qué encontraría»: consultas reales del estudio, sin gastar tokens. */
export async function previewAgent(input: {
  store: DataStore;
  firmId: string;
  agent: Pick<AgentRecord, "allowedTools">;
  today: string;
}): Promise<PreviewResult> {
  const context = await gatherAgentContext(input.store, input.firmId, input.agent.allowedTools);
  const found = contextFindings(context, input.today);
  const caseName = (id: string | null) => {
    const matter = context.cases.find((item) => item.id === id);
    return matter ? matter.tag || matter.title : "";
  };
  const items = readsOf(input.agent.allowedTools).map((tool): PreviewItem => {
    const base = { tool, title: READ_TOOLS[tool].title, module: READ_TOOLS[tool].module };
    switch (tool) {
      case "list_deadlines": {
        const open = context.deadlines.filter((item) => !item.done);
        return {
          ...base,
          count: open.length,
          relevant: found.list_deadlines.length,
          relevantLabel: "vencen en los próximos 14 días",
          sample: [...found.list_deadlines]
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .slice(0, SAMPLE)
            .map((item) => cut(`${item.title} · ${item.dueDate}`)),
        };
      }
      case "list_cases": {
        const active = context.cases.filter((item) => item.status !== "cerrado");
        return {
          ...base,
          count: active.length,
          relevant: found.list_cases.length,
          relevantLabel: "sin movimiento hace 7 días o más",
          sample: found.list_cases.slice(0, SAMPLE).map((item) => cut(item.tag || item.title)),
        };
      }
      case "list_documents":
        return {
          ...base,
          count: context.documents.length,
          relevant: context.documents.length,
          relevantLabel: "archivos para revisar",
          sample: context.documents
            .slice(0, SAMPLE)
            .map((item) => cut([item.originalName, caseName(item.caseId)].filter(Boolean).join(" · "))),
        };
      case "list_clients":
        return {
          ...base,
          count: context.clients.length,
          relevant: found.list_clients.length,
          relevantLabel: "con casos vinculados",
          sample: found.list_clients.slice(0, SAMPLE).map((item) => cut(item.name)),
        };
      case "list_meetings":
        return {
          ...base,
          count: context.meetings.length,
          relevant: found.list_meetings.length,
          relevantLabel: "pendientes de minuta",
          sample: found.list_meetings.slice(0, SAMPLE).map((item) => cut(item.title)),
        };
    }
  });
  return { mode: "preview", today: input.today, items };
}

/** «Ensayar su trabajo»: una ronda de solo lectura. No escribe nada en el almacén. */
export async function trialAgent(input: {
  store: DataStore;
  firmId: string;
  agent: AgentDraftSpec & Pick<AgentRecord, "slug">;
  sources: Pick<AgentSourceRecord, "kind" | "title" | "content">[];
  today: string;
}): Promise<TrialResult> {
  const ai = resolveLlmProvider() !== "mock";
  const plan = await planAgentWork({
    store: input.store,
    firmId: input.firmId,
    agent: input.agent,
    sources: input.sources,
    today: input.today,
    trial: true,
    logId: `ensayo:${input.agent.slug || "borrador"}`,
  });
  const caseLabel = (id: string | null) => {
    const matter = plan.context.cases.find((item) => item.id === id);
    return matter ? matter.tag || matter.title : null;
  };
  const autonomy = input.agent.autonomy;
  const proposals: TrialProposal[] = plan.drafts.map((draft) => ({
    title: draft.title,
    description: draft.description,
    actionType: draft.actionType,
    actionTitle: ACTION_TOOLS[draft.actionType].title,
    caseLabel: caseLabel(draft.caseId),
    sensitive: ACTION_TOOLS[draft.actionType].sensitive,
    alone: appliesAlone(autonomy, draft.actionType),
  }));
  const trace = [
    ...plan.steps,
    ...plan.drafts.map((draft) =>
      autonomy === "observe"
        ? ({ state: "nota", do: draft.title, area: ACTION_TOOLS[draft.actionType].module, with: "Solo avisaría" } as const)
        : proposalStep(draft, autonomy),
    ),
  ];
  const demo = plan.provider === "determinista";
  const count = proposals.length;
  const fallbackSummary =
    autonomy === "observe"
      ? `Encontraría ${count} hallazgo${count === 1 ? "" : "s"} y te avisaría sin proponer cambios.`
      : `Prepararía ${count} propuesta${count === 1 ? "" : "s"}${count ? " con los datos de hoy" : ""}.`;
  return {
    mode: "trial",
    today: input.today,
    demo,
    notice: demo
      ? ai
        ? "El proveedor de IA no respondió a tiempo; el ensayo usó las reglas locales de LexIA."
        : "Modo demo: no hay un proveedor de IA configurado. El ensayo usa las reglas locales de LexIA y no gasta tokens."
      : null,
    model: plan.model ?? (ai ? modelFor(input.agent.modelTier).model : null),
    tierLabel: TIERS[input.agent.modelTier].label,
    summary: plan.summary || fallbackSummary,
    trace,
    proposals,
    tokensIn: plan.usage?.inputTokens ?? 0,
    tokensOut: plan.usage?.outputTokens ?? 0,
    estimatedCostUsd: plan.model ? estimateCostUsd(plan.model, plan.usage) : 0,
  };
}

import type { AgentStep, AttachmentMeta, Citation, RetrievalInfo } from "@/lib/types";

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type AgentRequest = {
  message: string;
  /** Texto original del usuario (sin el bloque de contexto) para buscar fuentes. */
  query?: string;
  matterId?: string;
  clientId?: string;
  screen?: string;
  history?: ChatTurn[];
  attachments?: AttachmentMeta[];
  approved?: boolean;
  sourceNames?: string[] | null;
};

export type AgentPlan = {
  needsApproval: boolean;
  plan: AgentStep[];
};

export type AgentResult = {
  content: string;
  citations: Citation[];
  steps: AgentStep[];
  provider: "mock" | "openai" | "anthropic";
  retrieval?: RetrievalInfo;
};

export type StreamEvent =
  | { type: "plan"; needsApproval: boolean; plan: AgentStep[] }
  | { type: "step"; step: AgentStep }
  | { type: "result"; result: AgentResult }
  | { type: "error"; message: string };

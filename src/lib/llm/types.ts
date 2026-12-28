import type { AgentStep, AttachmentMeta, Citation } from "@/lib/types";

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type AgentRequest = {
  message: string;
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
};

export type StreamEvent =
  | { type: "plan"; needsApproval: boolean; plan: AgentStep[] }
  | { type: "step"; step: AgentStep }
  | { type: "result"; result: AgentResult }
  | { type: "error"; message: string };

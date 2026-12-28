export type AgentAutonomy = "observe" | "propose" | "execute";
export type AgentModelTier = "haiku" | "sonnet" | "opus";
export type AgentTriggerType = "daily_round" | "event" | "manual" | "delegated";
export type AgentActionType =
  | "create_deadline"
  | "flag_risk"
  | "follow_up_client"
  | "generate_minutes"
  | "case_note";
/** `approved` = reclamada y en ejecución; `failed` = aprobada pero la acción no pudo aplicarse. */
export type AgentProposalStatus = "pending" | "approved" | "rejected" | "executed" | "failed";

export type AgentRecord = {
  id: string;
  firmId: string;
  slug: string;
  name: string;
  role: string;
  mission: string;
  instructions: string;
  allowedTools: string[];
  triggers: string[];
  autonomy: AgentAutonomy;
  runDaily: boolean;
  dailyLimit: number;
  modelTier: AgentModelTier;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AgentRunRecord = {
  id: string;
  firmId: string;
  agentId: string;
  triggerType: AgentTriggerType;
  triggerPayload: Record<string, unknown>;
  status: string;
  summary: string;
  trace: unknown[];
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
  startedAt: string;
  finishedAt: string | null;
};

export type AgentProposalRecord = {
  id: string;
  firmId: string;
  agentId: string;
  runId: string | null;
  caseId: string | null;
  clientId: string | null;
  title: string;
  description: string;
  actionType: AgentActionType;
  payload: Record<string, unknown>;
  status: AgentProposalStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type AgentJobRecord = {
  id: string;
  firmId: string;
  parentJobId: string | null;
  fromAgentId: string | null;
  toAgentId: string | null;
  instructions: string;
  status: string;
  result: string;
  depth: number;
  createdAt: string;
};

export type AgentEvent = {
  type: string;
  payload?: Record<string, unknown>;
  depth?: number;
};

export const MAX_AGENT_DEPTH = 3;

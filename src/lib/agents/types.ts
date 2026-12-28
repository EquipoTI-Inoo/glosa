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

/** Cara del agente: índices de COLORS, SHAPES y EYES de AgentAvatar.tsx. */
export type AgentLook = { color: number; shape: number; eyes: number };
/** Trato con el que escribe. "" = sin preferencia. */
export type AgentTone = "cercano" | "formal" | "directo" | "didactico" | "";
export type AgentRuleKind = "must" | "never";
export type AgentRule = { kind: AgentRuleKind; text: string };
export type AgentSourceKind = "document" | "policy";

/** Conocimiento propio de un agente (tabla agent_sources). Se guarda el texto, no el archivo. */
export type AgentSourceRecord = {
  id: string;
  firmId: string;
  agentId: string;
  kind: AgentSourceKind;
  title: string;
  content: string;
  meta: Record<string, unknown>;
  createdAt: string;
};

/** Un paso de la traza de un trabajo: qué hizo, dónde lo miró y en qué quedó (Trace.tsx de Nortia). */
export type AgentTraceStep = {
  state: "leido" | "hecho" | "propuesto" | "error" | "nota";
  do: string;
  area?: string;
  with?: string;
};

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
  /** Campos del estudio de agentes (migración 005). Ver defaults en normalizeAgent(). */
  look: AgentLook;
  tone: AgentTone;
  rules: AgentRule[];
  /** Instrucciones manuales (modo Avanzado). "" = modo Guiado. */
  prompt: string;
  /** Agente personal: solo lo ve y usa esta persona. null = de todo el estudio. */
  ownerId: string | null;
  teamId: string | null;
  archivedAt: string | null;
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

import type { Agreement } from "@/lib/modules/types";

export type MeetingSource = "manual" | "chrome_meet" | "chrome_zoom" | "upload";
export type MeetingStatus = "draft" | "final";

export type MeetingRecord = {
  id: string;
  firmId: string;
  caseId: string | null;
  clientId: string | null;
  title: string;
  source: MeetingSource;
  meetingUrl: string;
  startedAt: string | null;
  durationSeconds: number;
  transcript: string;
  summary: string;
  agreements: Agreement[];
  risks: string[];
  openQuestions: string[];
  participants: string[];
  emailDraft: string;
  status: MeetingStatus;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ExtensionTokenRecord = {
  id: string;
  firmId: string;
  userId: string;
  label: string;
  tokenHash: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  expiresAt?: string | null;
  createdAt: string;
};

export type MeetingAnalysisResult = {
  summary: string;
  minute: string;
  agreements: Agreement[];
  risks: string[];
  questions: string[];
  participants: string[];
  email: string;
  provider: "anthropic" | "openai" | "heuristic";
};

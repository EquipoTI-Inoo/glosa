import { randomBytes } from "node:crypto";
import { emitAgentEvent } from "@/lib/agents";
import { getStore } from "@/lib/db";
import { DEMO_FIRM_ID } from "@/lib/db/memory";
import { analyzeMeetingSmart } from "@/lib/meetings/analyze";
import type { MeetingRecord, MeetingSource, MeetingStatus } from "@/lib/meetings/types";

function uid(prefix: string) {
  return `${prefix}-${randomBytes(6).toString("hex")}`;
}

export async function saveMeeting(input: Partial<MeetingRecord> & { transcript?: string; createdBy?: string | null }) {
  const store = getStore();
  const matter = input.caseId ? await store.getCase(input.caseId) : null;
  const now = new Date().toISOString();
  const meeting: MeetingRecord = {
    id: input.id?.trim() || uid("mtg"),
    firmId: input.firmId || DEMO_FIRM_ID,
    caseId: input.caseId ?? matter?.id ?? null,
    clientId: input.clientId ?? matter?.clientId ?? null,
    title: input.title?.trim() || "Reunión del estudio",
    source: (input.source as MeetingSource) || "manual",
    meetingUrl: input.meetingUrl ?? "",
    startedAt: input.startedAt ?? now,
    durationSeconds: Number(input.durationSeconds ?? 0),
    transcript: input.transcript ?? "",
    summary: input.summary ?? "",
    agreements: input.agreements ?? [],
    risks: input.risks ?? [],
    openQuestions: input.openQuestions ?? [],
    participants: input.participants ?? [],
    emailDraft: input.emailDraft ?? "",
    status: (input.status as MeetingStatus) || "draft",
    createdBy: input.createdBy ?? null,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  };
  const saved = await store.upsertMeeting(meeting);
  const pending = saved.status === "draft" || saved.agreements.some((item) => item.dueDate);
  if (pending) {
    await emitAgentEvent({
      type: "meeting.pending_minutes",
      payload: { meetingId: saved.id, caseId: saved.caseId, title: saved.title },
    });
  }
  return saved;
}

export async function analyzeAndMaybeSave(input: {
  text: string;
  persist?: boolean;
  meeting?: Partial<MeetingRecord>;
  createdBy?: string | null;
}) {
  const analysis = await analyzeMeetingSmart(input.text);
  if (!input.persist) return { analysis, meeting: null };
  const meeting = await saveMeeting({
    ...input.meeting,
    transcript: input.text,
    summary: analysis.minute || analysis.summary,
    agreements: analysis.agreements,
    risks: analysis.risks,
    openQuestions: analysis.questions,
    participants: analysis.participants,
    emailDraft: analysis.email,
    createdBy: input.createdBy ?? null,
  });
  return { analysis, meeting };
}

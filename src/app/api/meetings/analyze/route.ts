import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { analyzeAndMaybeSave } from "@/lib/meetings/service";
import type { MeetingRecord } from "@/lib/meetings/types";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const body = (await request.json()) as { text?: string; persist?: boolean; meeting?: Partial<MeetingRecord> };
  if (!body.text?.trim()) {
    return withCors(request, Response.json({ error: "Pegue la transcripción o las notas de la reunión." }, { status: 400 }));
  }
  const result = await analyzeAndMaybeSave({
    text: body.text,
    persist: Boolean(body.persist),
    meeting: body.meeting,
    createdBy: auth.session.id ?? null,
  });
  return withCors(request, Response.json(result));
}

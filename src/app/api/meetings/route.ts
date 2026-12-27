import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore } from "@/lib/db";
import { analyzeAndMaybeSave, saveMeeting } from "@/lib/meetings/service";
import type { MeetingRecord } from "@/lib/meetings/types";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const meetings = await getStore().listMeetings();
  return withCors(request, Response.json({ meetings }));
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const body = (await request.json()) as Partial<MeetingRecord> & { analyze?: boolean };
  if (!body.transcript?.trim() && !body.title?.trim()) {
    return withCors(request, Response.json({ error: "Indique el título o la transcripción de la reunión." }, { status: 400 }));
  }
  if (body.analyze && body.transcript?.trim()) {
    const result = await analyzeAndMaybeSave({
      text: body.transcript,
      persist: true,
      meeting: body,
      createdBy: auth.session.id ?? null,
    });
    return withCors(request, Response.json(result, { status: 201 }));
  }
  const meeting = await saveMeeting({ ...body, createdBy: auth.session.id ?? null });
  return withCors(request, Response.json({ meeting }, { status: 201 }));
}

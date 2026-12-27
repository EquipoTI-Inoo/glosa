import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore } from "@/lib/db";
import type { MeetingRecord } from "@/lib/meetings/types";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request, ctx: RouteContext<"/api/meetings/[id]">) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const meeting = await getStore().getMeeting(id);
  if (!meeting) return withCors(request, Response.json({ error: "Reunión no encontrada." }, { status: 404 }));
  return withCors(request, Response.json({ meeting }));
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/meetings/[id]">) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const current = await getStore().getMeeting(id);
  if (!current) return withCors(request, Response.json({ error: "Reunión no encontrada." }, { status: 404 }));
  const body = (await request.json()) as Partial<MeetingRecord>;
  const meeting = await getStore().upsertMeeting({
    ...current,
    ...body,
    id,
    updatedAt: new Date().toISOString(),
  });
  return withCors(request, Response.json({ meeting }));
}

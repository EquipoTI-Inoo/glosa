import { emitAgentEvent } from "@/lib/agents";
import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { requireSession } from "@/lib/auth/server";
import { normalizeMatter } from "@/lib/cases/display";
import { getStore } from "@/lib/db";
import type { Matter } from "@/lib/types";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  const cases = await getStore().listCases();
  return withCors(request, Response.json({ cases }));
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const body = (await request.json()) as Partial<Matter>;
  const matter = normalizeMatter({
    ...body,
    id: body.id?.trim() || `mat-${Date.now()}`,
    title: body.title?.trim() || "Nuevo caso",
    tag: body.tag?.trim() || body.title?.trim() || "Nuevo caso",
  });
  const saved = await getStore().upsertCase(matter);
  await emitAgentEvent({
    type: "case.created",
    payload: { caseId: saved.id, clientId: saved.clientId, tag: saved.tag },
  });
  return Response.json({ case: saved }, { status: 201 });
}

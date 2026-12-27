import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import type { CaseDeadlineRecord } from "@/lib/db/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const caseId = new URL(request.url).searchParams.get("caseId") ?? undefined;
  const deadlines = await getStore().listDeadlines(caseId);
  return Response.json({ deadlines });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const body = (await request.json()) as Partial<CaseDeadlineRecord> & { matterId?: string };
  const caseId = body.caseId || body.matterId;
  if (!caseId || !body.title?.trim() || !body.dueDate) {
    return Response.json({ error: "Indique el caso, el título y la fecha del plazo." }, { status: 400 });
  }
  const deadline = await getStore().upsertDeadline({
    id: body.id?.trim() || `plz-${Date.now()}`,
    caseId,
    title: body.title.trim(),
    dueDate: body.dueDate,
    kind: body.kind ?? "contractual",
    materia: body.materia ?? "",
    source: body.source ?? "Reunión",
    done: Boolean(body.done),
  });
  return Response.json({ deadline }, { status: 201 });
}

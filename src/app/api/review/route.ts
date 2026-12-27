import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { reviewDocument } from "@/lib/review/remote";

export async function POST(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const body = (await request.json()) as { text?: string; caseId?: string };
  if (!body.text?.trim()) {
    return Response.json({ error: "Pegue o cargue un contrato." }, { status: 400 });
  }
  const result = await reviewDocument(body.text);
  await getStore().saveFindings(body.caseId ?? null, result.findings);
  return Response.json(result);
}

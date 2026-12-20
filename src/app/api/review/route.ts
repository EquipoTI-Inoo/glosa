import { reviewContract } from "@/lib/review/engine";

export async function POST(request: Request) {
  const body = (await request.json()) as { text?: string };
  if (!body.text?.trim()) {
    return Response.json({ error: "Pegue o cargue un contrato." }, { status: 400 });
  }
  return Response.json({ findings: reviewContract(body.text) });
}

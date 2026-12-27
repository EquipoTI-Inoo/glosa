import { requireSession } from "@/lib/auth/server";
import { normalizeMatter } from "@/lib/cases/display";
import { getStore } from "@/lib/db";
import type { Matter } from "@/lib/types";

export async function GET(_request: Request, ctx: RouteContext<"/api/cases/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const matter = await getStore().getCase(id);
  if (!matter) return Response.json({ error: "Caso no encontrado." }, { status: 404 });
  const documents = await getStore().listDocuments(id);
  return Response.json({ case: matter, documents });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/cases/[id]">) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const current = await getStore().getCase(id);
  if (!current) return Response.json({ error: "Caso no encontrado." }, { status: 404 });
  const body = (await request.json()) as Partial<Matter>;
  const matter = normalizeMatter({ ...current, ...body, id });
  const saved = await getStore().upsertCase(matter);
  return Response.json({ case: saved });
}

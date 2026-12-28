import { requireSession } from "@/lib/auth/server";
import { searchJurisprudence } from "@/lib/search/jurisprudence";
import type { EntityKind } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const yearParam = url.searchParams.get("year");
  const results = searchJurisprudence({
    query: url.searchParams.get("q") ?? "",
    entity: (url.searchParams.get("entity") as EntityKind | "Todas") || "Todas",
    materia: url.searchParams.get("materia") || "Todas",
    year: yearParam && yearParam !== "Todos" ? Number(yearParam) : "Todos",
  });
  return Response.json({ results });
}

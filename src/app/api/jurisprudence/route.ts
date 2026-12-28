import { requireSession } from "@/lib/auth/server";
import { jsonError } from "@/lib/http";
import { searchJurisprudence } from "@/lib/search/jurisprudence";
import type { EntityKind } from "@/lib/types";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const yearParam = url.searchParams.get("year")?.trim();
  let year: number | "Todos" = "Todos";
  if (yearParam && yearParam !== "Todos") {
    const parsed = Number(yearParam);
    if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 2100) {
      return jsonError("El año indicado no es válido.", 400);
    }
    year = parsed;
  }
  const results = searchJurisprudence({
    query: url.searchParams.get("q") ?? "",
    entity: (url.searchParams.get("entity") as EntityKind | "Todas") || "Todas",
    materia: url.searchParams.get("materia") || "Todas",
    year,
  });
  return Response.json({ results });
}

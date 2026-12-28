import { randomBytes } from "node:crypto";
import { requireSession } from "@/lib/auth/server";
import { getStore } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { isoDateField, optionalText, readJson } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;
  try {
    const caseId = new URL(request.url).searchParams.get("caseId") || undefined;
    const deadlines = await getStore().listDeadlines(auth.session.firmId, caseId);
    return Response.json({ deadlines });
  } catch (error) {
    return errorResponse(error, "No se pudieron cargar los plazos.");
  }
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const caseId =
      (typeof body.caseId === "string" && body.caseId) || (typeof body.matterId === "string" && body.matterId) || "";
    const title = optionalText(body.title, 300) ?? "";
    if (!caseId || !title || !body.dueDate) {
      return jsonError("Indique el caso, el título y la fecha del plazo.", 400);
    }
    const dueDate = isoDateField(body.dueDate, "La fecha del plazo");
    const store = getStore();
    const matter = await store.getCase(auth.session.firmId, caseId);
    if (!matter) return jsonError("Caso no encontrado.", 404);
    const deadline = await store.upsertDeadline(auth.session.firmId, {
      id: `plz-${randomBytes(6).toString("hex")}`,
      caseId: matter.id,
      title,
      dueDate,
      kind: optionalText(body.kind, 60) || "contractual",
      materia: optionalText(body.materia, 200) ?? "",
      source: optionalText(body.source, 200) || "Reunión",
      done: body.done === true,
    });
    return Response.json({ deadline }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "No se pudo crear el plazo.");
  }
}

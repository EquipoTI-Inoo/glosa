import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { scopeFor } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { analyzeAndMaybeSave, parseMeetingInput } from "@/lib/meetings/service";
import { readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

/**
 * Analiza notas o una transcripción. Con `persist` guarda: si se indica
 * `meetingId` actualiza esa reunión (si el usuario tiene acceso); si no, crea una nueva.
 */
export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim()) {
      return withCors(request, jsonError("Pegue la transcripción o las notas de la reunión.", 400));
    }
    const rawMeeting = body.meeting && typeof body.meeting === "object" ? (body.meeting as Record<string, unknown>) : {};
    const meetingId =
      typeof body.meetingId === "string" && body.meetingId
        ? body.meetingId
        : typeof rawMeeting.id === "string" && rawMeeting.id
          ? rawMeeting.id
          : null;
    const result = await analyzeAndMaybeSave({
      scope: scopeFor(auth.session),
      text,
      persist: body.persist === true,
      meetingId,
      meeting: parseMeetingInput(rawMeeting),
    });
    return withCors(request, Response.json(result));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo analizar la reunión."));
  }
}

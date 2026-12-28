import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore, scopeFor } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { analyzeAndMaybeSave, parseMeetingInput, saveMeeting } from "@/lib/meetings/service";
import { readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const meetings = await getStore().listMeetings(scopeFor(auth.session));
    return withCors(request, Response.json({ meetings }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudieron cargar las reuniones."));
  }
}

/** Crea una reunión nueva. El body nunca puede fijar id, firmId ni createdBy. */
export async function POST(request: Request) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const body = await readJson(request);
    const input = parseMeetingInput(body);
    if (!input.transcript?.trim() && !input.title?.trim()) {
      return withCors(request, jsonError("Indique el título o la transcripción de la reunión.", 400));
    }
    const scope = scopeFor(auth.session);
    if (body.analyze === true && input.transcript?.trim()) {
      const result = await analyzeAndMaybeSave({ scope, text: input.transcript, persist: true, meeting: input });
      return withCors(request, Response.json(result, { status: 201 }));
    }
    const meeting = await saveMeeting(scope, input);
    return withCors(request, Response.json({ meeting }, { status: 201 }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo guardar la reunión."));
  }
}

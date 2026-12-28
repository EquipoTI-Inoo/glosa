import { corsPreflight, requireApiAuth, withCors } from "@/lib/auth/api";
import { getStore, scopeFor } from "@/lib/db";
import { errorResponse, jsonError } from "@/lib/http";
import { parseMeetingInput, updateMeeting } from "@/lib/meetings/service";
import { readJson } from "@/lib/validation";

export async function OPTIONS(request: Request) {
  return corsPreflight(request);
}

export async function GET(request: Request, ctx: RouteContext<"/api/meetings/[id]">) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const meeting = await getStore().getMeeting(scopeFor(auth.session), id);
    if (!meeting) return withCors(request, jsonError("Reunión no encontrada.", 404));
    return withCors(request, Response.json({ meeting }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo cargar la reunión."));
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/meetings/[id]">) {
  const auth = await requireApiAuth(request);
  if (auth.error) return auth.error;
  try {
    const { id } = await ctx.params;
    const input = parseMeetingInput(await readJson(request));
    const meeting = await updateMeeting(scopeFor(auth.session), id, input);
    return withCors(request, Response.json({ meeting }));
  } catch (error) {
    return withCors(request, errorResponse(error, "No se pudo guardar la reunión."));
  }
}

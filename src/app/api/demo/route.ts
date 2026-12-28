import { jsonError } from "@/lib/http";
import { checkRateLimit, DEMO_RATE_LIMIT } from "@/lib/demo/rate-limit";
import { saveDemoRequest } from "@/lib/demo/store";
import { MAX_BODY_BYTES, normalizeDemoInput, validateDemoInput } from "@/lib/demo/validate";

const NOINDEX = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } as const;

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "anon";
}

/** Solicitud de demostración de la web pública. */
export async function POST(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    return jsonError("Envía la solicitud en formato JSON.", 415, NOINDEX);
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) {
    return jsonError("La solicitud es demasiado grande. Acorta el mensaje e inténtalo de nuevo.", 413, NOINDEX);
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return jsonError("No pudimos leer la solicitud.", 400, NOINDEX);
  }
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
    return jsonError("La solicitud es demasiado grande. Acorta el mensaje e inténtalo de nuevo.", 413, NOINDEX);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return jsonError("El formato de la solicitud no es válido.", 400, NOINDEX);
  }

  const input = normalizeDemoInput(raw);

  // Honeypot: los bots completan el campo oculto. Se responde como éxito sin guardar.
  if (input.website) {
    return Response.json({ ok: true, message: "Recibimos tu solicitud." }, { status: 200, headers: NOINDEX });
  }

  const limit = checkRateLimit(clientIp(request));
  if (!limit.allowed) {
    return Response.json(
      {
        error: `Recibimos demasiadas solicitudes desde tu conexión. Espera unos minutos e inténtalo de nuevo (máximo ${DEMO_RATE_LIMIT.max} cada 10 minutos).`,
      },
      { status: 429, headers: { ...NOINDEX, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const errors = validateDemoInput(input);
  if (Object.keys(errors).length) {
    return Response.json({ error: "Revisa los campos marcados.", fields: errors }, { status: 400, headers: NOINDEX });
  }

  try {
    const { record, stored } = await saveDemoRequest(input);
    return Response.json(
      { ok: true, id: record.id, stored, message: "Recibimos tu solicitud. Te contactaremos al correo indicado." },
      { status: 201, headers: NOINDEX },
    );
  } catch (error) {
    console.error("[LexIA] No se pudo guardar la solicitud de demo:", error);
    return jsonError("No pudimos registrar tu solicitud en este momento. Inténtalo de nuevo en unos minutos.", 503, NOINDEX);
  }
}

import { runDailyRound } from "@/lib/agents";
import { forbidden, requireSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";
import { errorResponse, safeEqual } from "@/lib/http";

/**
 * Ronda diaria. Con el header x-cron-secret correcto corre para todos los
 * estudios; con sesión de admin/socio corre solo para su estudio.
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const header = request.headers.get("x-cron-secret")?.trim();
  const cronOk = Boolean(cronSecret && header && safeEqual(header, cronSecret));
  try {
    if (cronOk) {
      return Response.json({ results: await runDailyRound() });
    }
    const auth = await requireSession(request);
    if (auth.error) return auth.error;
    if (!canManageUsers(auth.session.role)) {
      return forbidden("Solo un administrador o socio puede correr la ronda diaria.");
    }
    return Response.json({ results: await runDailyRound(auth.session.firmId) });
  } catch (error) {
    return errorResponse(error, "No se pudo correr la ronda diaria.");
  }
}

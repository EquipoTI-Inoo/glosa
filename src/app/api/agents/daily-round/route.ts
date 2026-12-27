import { runDailyRound } from "@/lib/agents";
import { getRequestSession } from "@/lib/auth/server";
import { canManageUsers } from "@/lib/auth/session";

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const header = request.headers.get("x-cron-secret")?.trim();
  const cronOk = Boolean(cronSecret && header && header === cronSecret);
  if (!cronOk) {
    const session = await getRequestSession();
    if (!session) return Response.json({ error: "Debe iniciar sesión." }, { status: 401 });
    if (!canManageUsers(session.role)) {
      return Response.json({ error: "Solo un administrador o socio puede correr la ronda diaria." }, { status: 403 });
    }
  }
  const results = await runDailyRound();
  return Response.json({ results });
}

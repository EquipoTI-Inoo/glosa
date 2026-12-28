import { connection } from "next/server";
import { ROLE_LABELS } from "@/lib/auth/session";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/db/memory";
import { isDemoMode } from "@/lib/runtime";

/**
 * Indica si el login debe ofrecer las cuentas de demostración. Solo responde
 * con cuentas cuando LEXIA_DEMO_MODE=true y NODE_ENV no es "production"; en
 * cualquier otro caso no revela nada.
 */
export async function GET() {
  // Se evalúa en cada petición (no en el build).
  await connection();
  if (!isDemoMode()) return Response.json({ enabled: false });
  return Response.json({
    enabled: true,
    password: DEMO_PASSWORD,
    accounts: DEMO_ACCOUNTS.map((account) => ({
      email: account.email,
      name: account.name,
      role: account.role,
      roleLabel: ROLE_LABELS[account.role],
    })),
  });
}

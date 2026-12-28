import { cookies } from "next/headers";
import { destroyLoginSession, sessionCookieOptions } from "@/lib/auth/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    await destroyLoginSession(token);
  } catch (error) {
    console.error("[LexIA] No se pudo cerrar la sesión en el almacén:", error);
  }
  cookieStore.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
  return Response.json({ ok: true });
}

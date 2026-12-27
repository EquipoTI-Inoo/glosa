import { cookies } from "next/headers";
import { authenticate, createLoginSession, sessionCookieOptions } from "@/lib/auth/server";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };
  if (!body.email?.trim() || !body.password) {
    return Response.json({ error: "Ingresa tu correo corporativo y contraseña." }, { status: 400 });
  }
  const user = await authenticate(body.email, body.password);
  if (!user) {
    return Response.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }
  const { token, session } = await createLoginSession(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
  return Response.json({ session });
}

import { getRequestSession, registerUser } from "@/lib/auth/server";
import type { RoleId } from "@/lib/auth/session";

const ROLES: RoleId[] = ["admin", "socio", "abogado", "practicante"];

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
    name?: string;
    role?: RoleId;
  };
  if (!body.email?.trim() || !body.password || !body.name?.trim()) {
    return Response.json({ error: "Complete nombre, correo y contraseña." }, { status: 400 });
  }
  const role = body.role && ROLES.includes(body.role) ? body.role : "abogado";
  const actor = await getRequestSession();
  const result = await registerUser({
    email: body.email,
    password: body.password,
    name: body.name,
    role,
    actor,
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json(
    {
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: result.user.role,
      },
    },
    { status: 201 },
  );
}

import { getRequestSession } from "@/lib/auth/server";

export async function GET() {
  const session = await getRequestSession();
  if (!session) return Response.json({ session: null }, { status: 401 });
  return Response.json({ session });
}

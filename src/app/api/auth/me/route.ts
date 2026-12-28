import { getRequestSession } from "@/lib/auth/server";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    const session = await getRequestSession();
    if (!session) return Response.json({ session: null }, { status: 401 });
    return Response.json({ session });
  } catch (error) {
    return errorResponse(error);
  }
}

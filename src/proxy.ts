import { NextResponse, type NextRequest } from "next/server";
import { BLOG_SLUGS } from "@/lib/blog/slugs";

const KNOWN = new Set<string>(BLOG_SLUGS);

/** Ruta que no existe: Next responde su not-found con estado 404 real. */
const NOT_FOUND_REWRITE = "/_lexia-no-encontrado";

/**
 * Con Cache Components, /blog/[slug] con un slug desconocido emitiría el shell
 * con 200 antes de notFound(). Aquí se reescribe a una ruta inexistente para que
 * la respuesta sea un 404 real (y noindex).
 */
export function proxy(request: NextRequest) {
  const match = /^\/blog\/([^/]+)\/?$/.exec(request.nextUrl.pathname);
  if (match && !KNOWN.has(decodeURIComponent(match[1]))) {
    return NextResponse.rewrite(new URL(NOT_FOUND_REWRITE, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/blog/:slug"],
};

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { BLOG_SLUGS } from "@/lib/blog/slugs";
import { isPrivatePath } from "@/lib/seo/http-rules";

const KNOWN = new Set<string>(BLOG_SLUGS);

/** Ruta que no existe: Next responde su not-found con estado 404 real. */
const NOT_FOUND_REWRITE = "/_lexia-no-encontrado";

function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

/**
 * - En /blog/[slug]: slugs desconocidos o mal codificados responden 404 real (y noindex).
 * - En rutas privadas de la app (salvo /login y /api): redirige en servidor (307) a /login
 *   cuando no hay cookie de sesión, evitando servir el shell privado sin sesión.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = /^\/blog\/([^/]+)\/?$/.exec(pathname);
  if (match) {
    const decoded = safeDecode(match[1]);
    if (!decoded || !KNOWN.has(decoded)) {
      return NextResponse.rewrite(new URL(NOT_FOUND_REWRITE, request.url));
    }
    return NextResponse.next();
  }

  if (
    pathname !== "/login" &&
    !pathname.startsWith("/login/") &&
    !pathname.startsWith("/api/") &&
    pathname !== "/api" &&
    isPrivatePath(pathname)
  ) {
    const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
    if (!hasCookie) {
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl, 307);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/blog/:slug",
    "/inicio/:path*",
    "/chat/:path*",
    "/revisor/:path*",
    "/redactor/:path*",
    "/fuentes/:path*",
    "/casos/:path*",
    "/clientes/:path*",
    "/agenda/:path*",
    "/plazos/:path*",
    "/equipo-ia/:path*",
    "/reuniones/:path*",
    "/asistente-documental/:path*",
    "/biblioteca/:path*",
    "/analytics/:path*",
    "/herramientas/:path*",
    "/cronologia/:path*",
    "/jurisprudencia/:path*",
    "/usuarios/:path*",
    "/perfil/:path*",
    "/identidad/:path*",
  ],
};

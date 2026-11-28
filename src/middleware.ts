import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "./lib/session";

/** Primera barrera de seguridad: sólo usuarios con sesión entran a /admin y /arbitro.
 *  Cada página y cada acción vuelve a comprobar el rol contra la base de datos. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const toLogin = () => {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  };
  if (pathname.startsWith("/admin")) {
    if (!session) return toLogin();
    if (session.role !== "ADMIN") return NextResponse.redirect(new URL("/arbitro", req.url));
  }
  if (pathname.startsWith("/arbitro")) {
    if (!session) return toLogin();
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/arbitro/:path*"] };

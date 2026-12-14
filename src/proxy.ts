import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, homeForRole, verifySession } from "@/lib/session";
import type { Role } from "@/lib/constants";

// Optimistic redirects only. Pages and server actions re-check the session themselves.
const AREAS: [prefix: string, roles: Role[]][] = [
  ["/dashboard", ["individual"]],
  ["/company", ["company"]],
  ["/courier", ["courier"]],
  ["/admin", ["admin"]],
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if ((pathname === "/login" || pathname === "/register") && session) {
    return NextResponse.redirect(new URL(homeForRole(session.role), req.url));
  }

  const area = AREAS.find(([p]) => pathname === p || pathname.startsWith(p + "/"));
  if (area) {
    if (!session) {
      const url = new URL("/login", req.url);
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (!area[1].includes(session.role)) {
      return NextResponse.redirect(new URL(homeForRole(session.role), req.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/company/:path*", "/courier/:path*", "/admin/:path*", "/login", "/register"],
};

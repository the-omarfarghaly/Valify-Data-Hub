import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { devUser } from "@/lib/auth/rules";

/**
 * First, cheap gate: no session cookie, no page. It only checks that a cookie exists. The real
 * check (valid session, valify.me, on the access list) runs on the server in every page and server
 * action (`lib/auth/guard.ts`), because middleware can be bypassed (CVE-2025-29927, CVE-2026-44575).
 */

/** Paths that must open without a session. */
const PUBLIC = ["/sign-in", "/api/auth/", "/api/journey/warm", "/robots.txt", "/favicon.ico"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`))) return NextResponse.next();
  if (devUser()) return NextResponse.next();

  if (!getSessionCookie(request)) {
    // Server actions and data requests get a plain 401; pages go to sign-in.
    if (request.method !== "GET" || request.headers.has("next-action")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except Next.js build files. Prefetch and RSC requests are included.
  matcher: ["/((?!_next/static|_next/image).*)"],
};

import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Edge route protection for /account and /admin (CLAUDE.md Phase 1).
 * Defense in depth: server components re-verify via requireUser/requireAdmin —
 * this middleware is the fast first gate, not the only one.
 */

const PUBLIC_ACCOUNT_PATHS = new Set([
  "/account/login",
  "/account/register",
  "/account/forgot-password",
  "/account/reset-password",
]);

const ADMIN_ROLES = new Set(["owner", "manager", "support"]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (pathname.startsWith("/admin")) {
    if (!token) {
      const login = new URL("/account/login", request.url);
      login.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(login);
    }
    if (!ADMIN_ROLES.has(String(token.role))) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/account")) {
    const isPublic = PUBLIC_ACCOUNT_PATHS.has(pathname);
    if (isPublic && token) {
      // Already signed in — no reason to see login/register.
      return NextResponse.redirect(new URL("/account", request.url));
    }
    if (!isPublic && !token) {
      const login = new URL("/account/login", request.url);
      login.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};

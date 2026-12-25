import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

const ROLE_ROUTES: Record<string, string[]> = {
  gate_keeper: [
    "/dashboard",
    "/visitors",
    "/gate-logs",
    "/attendance",
    "/leaves",
    "/post-login-book",
  ],
  reception: [
    "/dashboard",
    "/inmates",
    "/admit",
    "/cells",
    "/gangs",
    "/properties",
    "/court-calendar",
    "/transfers",
    "/discharge",
    "/escapes",
    "/leaves",
    "/post-login-book",
  ],
  do: [
    "/dashboard",
    "/officers",
    "/inmates",
    "/cells",
    "/gangs",
    "/visitors",
    "/gate-logs",
    "/court-calendar",
    "/attendance",
    "/transfers",
    "/discharge",
    "/escapes",
    "/leaves",
    "/post-login-book",
    "/posts"
  ],
  hr: [
    "/dashboard",
    "/officers",
    "/transfers",
    "/attendance",
    "/leaves",
    "/post-login-book",
    "/register",
  ],
  admin: [
    "/dashboard",
    "/officers",
    "/facilities",
    "/inmates",
    "/admit",
    "/cells",
    "/gangs",
    "/visitors",
    "/gate-logs",
    "/court-calendar",
    "/attendance",
    "/transfers",
    "/properties",
    "/discharge",
    "/escapes",
    "/leaves",
    "/post-login-book",
    "/register",
    "/posts"
  ],
};

const PROTECTED_PREFIXES = Array.from(
  new Set(Object.values(ROLE_ROUTES).flat())
);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const session = await auth();
  if (!session?.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = (session.user as { role?: string }).role ?? "";
  const allowedRoutes = ROLE_ROUTES[role] ?? [];

  const isAllowed = allowedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (!isAllowed) {
    const fallbackPath = allowedRoutes[0] ?? "/login";
    return NextResponse.redirect(new URL(fallbackPath, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
};

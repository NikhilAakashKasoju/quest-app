import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-cookie";

// Server Components can't set cookies, so the 90-day cookie is extended here.
// Access is always checked against the database, never in this file.
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const value = request.cookies.get(SESSION_COOKIE)?.value;
  if (request.method === "GET" && value?.startsWith("p.")) {
    response.cookies.set(SESSION_COOKIE, value, sessionCookieOptions(value));
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = {
  matcher: [
    "/home/:path*",
    "/events/:path*",
    "/safety",
    "/connect",
    "/profile",
    "/alerts",
    "/checkin",
    "/rate/:path*",
    "/admin/:path*",
    "/reveal",
  ],
};

export const SESSION_DAYS = 90;
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production"
    ? "__Host-quest_session"
    : "quest_session";

/** Cookie values start with "p." (keep me signed in) or "s." (this visit). */
export function sessionCookieOptions(value: string) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(value.startsWith("p.") && { maxAge: SESSION_DAYS * 24 * 60 * 60 }),
  };
}

import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { sessions, teamMemberships, teams, users } from "@/db/schema";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  sessionCookieOptions,
} from "./session-cookie";
import { withTimeout } from "./timeout";
import { hashToken, newToken } from "./tokens";

const DAY = 24 * 60 * 60 * 1000;
const lifetime = (cookie: string) =>
  (cookie.startsWith("p.") ? SESSION_DAYS : 1) * DAY;

type Executor = Pick<typeof db, "insert">;

/** Saves a session and returns its cookie value. Works inside a transaction. */
export async function insertSession(
  executor: Executor,
  userId: string,
  remember: boolean,
) {
  const value = `${remember ? "p" : "s"}.${newToken()}`;
  await executor.insert(sessions).values({
    userId,
    tokenHash: hashToken(value),
    userAgent: (await headers()).get("user-agent")?.slice(0, 300),
    expiresAt: new Date(Date.now() + lifetime(value)),
  });
  return value;
}

export async function setSessionCookie(value: string) {
  (await cookies()).set(SESSION_COOKIE, value, sessionCookieOptions(value));
}

/** Ends this device's session only. */
export async function endSession() {
  const jar = await cookies();
  const value = jar.get(SESSION_COOKIE)?.value;
  if (value) {
    await withTimeout(
      db
        .delete(sessions)
        .where(eq(sessions.tokenHash, hashToken(value)))
        .execute(),
      10_000,
    );
  }
  // Set rather than delete: __Host- cookies need Secure on removal too.
  jar.set(SESSION_COOKIE, "", { ...sessionCookieOptions(""), maxAge: 0 });
}

/** Bookkeeping only, so a slow or failed write never blocks the page. */
async function recordUse(work: Promise<unknown>) {
  try {
    await withTimeout(work, 3000);
  } catch {
    console.error("Activity update failed");
  }
}

export const getCurrentUser = cache(async () => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  // Session and clock reads belong to the request, never to a prerender.
  await connection();
  const now = new Date();

  const query = db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      teamRevealedAt: users.teamRevealedAt,
      lastActiveAt: users.lastActiveAt,
      team: { slug: teams.slug, name: teams.name, motto: teams.motto },
      sessionId: sessions.id,
      lastUsedAt: sessions.lastUsedAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(teamMemberships, eq(teamMemberships.userId, users.id))
    .leftJoin(teams, eq(teams.id, teamMemberships.teamId))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(value)),
        gt(sessions.expiresAt, now),
        isNull(users.deactivatedAt),
      ),
    );
  const [row] = await withTimeout(query.execute(), 10_000);
  if (!row) return null;

  // Throttled, so ordinary page views stay read-only.
  if (now.getTime() - row.lastUsedAt.getTime() > DAY / 4) {
    await recordUse(
      db
        .update(sessions)
        .set({
          lastUsedAt: now,
          expiresAt: new Date(now.getTime() + lifetime(value)),
        })
        .where(eq(sessions.id, row.sessionId))
        .execute(),
    );
  }
  if (
    !row.lastActiveAt ||
    now.getTime() - row.lastActiveAt.getTime() > 60_000
  ) {
    await recordUse(
      db
        .update(users)
        .set({ lastActiveAt: now })
        .where(eq(users.id, row.id))
        .execute(),
    );
  }

  const { id, name, role, teamRevealedAt, team } = row;
  return { id, name, role, teamRevealedAt, team };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Every admin page and action calls this; the check is never only in the UI. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role === "participant") redirect("/home");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireUser();
  if (user.role !== "super_admin") redirect("/home");
  return user;
}

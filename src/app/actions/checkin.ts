"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { checkins, events, eventTeams, teamMemberships, teams } from "@/db/schema";
import { parseCheckinCode } from "@/lib/checkin-code";
import { attempt } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { formatTime } from "@/lib/time";
import { withTimeout } from "@/lib/timeout";

export type CheckinResult =
  | { ok: false; message: string }
  | {
      ok: true;
      eventId: string;
      title: string;
      teamSlug: string;
      teamName: string;
      teamCheckins: number;
      teamSize: number;
    };

const inputSchema = z.object({
  code: z.string().max(200),
  method: z.enum(["code", "qr"]),
});

const fail = (message: string): CheckinResult => ({ ok: false, message });

export async function checkIn(input: {
  code: string;
  method: "code" | "qr";
}): Promise<CheckinResult> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail("Enter the 6-character code.");
  try {
    if (!(await attempt(`checkin:${user.id}`, 10, 60))) {
      return fail("Too many tries. Please wait a minute.");
    }
    const code = parseCheckinCode(parsed.data.code);
    if (!code) return fail("That code isn't right. Check it and try again.");
    return await withTimeout(
      checkInUser(user.id, code, parsed.data.method),
      10_000,
    );
  } catch {
    console.error("Check-in failed");
    return fail("Something went wrong. Please try again.");
  }
}

async function checkInUser(
  userId: string,
  code: string,
  method: "code" | "qr",
): Promise<CheckinResult> {
  // One statement checks every rule and records the check-in atomically.
  const inserted = await db.execute<{ event_id: string; team_id: string }>(sql`
    insert into checkins (event_id, user_id, team_id, method)
    select e.id, tm.user_id, tm.team_id, ${method}::checkin_method
    from events e
    join event_teams et on et.event_id = e.id
    join team_memberships tm
      on tm.team_id = et.team_id and tm.user_id = ${userId}
    where e.code = ${code} and e.deleted_at is null
      and now() >= e.checkin_opens_at and now() < e.checkin_closes_at
    on conflict (event_id, user_id) do nothing
    returning event_id, team_id
  `);
  if (inserted.length === 0) return fail(await explainFailure(userId, code));

  const { event_id, team_id } = inserted[0];
  const [summary] = await db.execute<{
    title: string;
    slug: string;
    name: string;
    checkins: number;
    size: number;
  }>(sql`
    select e.title, t.slug, t.name,
      (select count(*)::int from checkins
        where event_id = e.id and team_id = t.id) as checkins,
      (select count(*)::int from team_memberships m
        join users u on u.id = m.user_id and u.deactivated_at is null
        where m.team_id = t.id) as size
    from events e, teams t
    where e.id = ${event_id} and t.id = ${team_id}
  `);
  return {
    ok: true,
    eventId: event_id,
    title: summary.title,
    teamSlug: summary.slug,
    teamName: summary.name,
    teamCheckins: summary.checkins,
    teamSize: summary.size,
  };
}

async function explainFailure(userId: string, code: string): Promise<string> {
  const [event] = await db
    .select({
      id: events.id,
      opensAt: events.checkinOpensAt,
      closesAt: events.checkinClosesAt,
      deletedAt: events.deletedAt,
    })
    .from(events)
    .where(eq(events.code, code));
  if (!event || event.deletedAt) {
    return "That code isn't right. Check it and try again.";
  }

  const [existing] = await db
    .select({ id: checkins.id })
    .from(checkins)
    .where(and(eq(checkins.eventId, event.id), eq(checkins.userId, userId)));
  if (existing) return "You've already checked in to this event.";

  const assigned = await db
    .select({ name: teams.name, mine: teamMemberships.userId })
    .from(eventTeams)
    .innerJoin(teams, eq(teams.id, eventTeams.teamId))
    .leftJoin(
      teamMemberships,
      and(
        eq(teamMemberships.teamId, teams.id),
        eq(teamMemberships.userId, userId),
      ),
    )
    .where(eq(eventTeams.eventId, event.id))
    .orderBy(teams.name);
  if (!assigned.some((team) => team.mine)) {
    const names = new Intl.ListFormat("en").format(
      assigned.map((team) => team.name),
    );
    return `This event is for ${names}.`;
  }

  const now = new Date();
  if (now < event.opensAt) {
    return `Check-in isn't open yet. It opens at ${formatTime(event.opensAt)}.`;
  }
  if (now >= event.closesAt) return "Check-in for this event has closed.";
  return "Something went wrong. Please try again.";
}

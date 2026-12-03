import { and, eq, isNull, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { events, eventTeams, teams } from "@/db/schema";

export async function listEvents() {
  const rows = await db.execute<{
    id: string;
    title: string;
    code: string;
    venue: string;
    starts_at: string;
    ends_at: string;
    opens_at: string;
    closes_at: string;
    teams: { slug: string; name: string }[];
    checkins: number;
    size: number;
    rating: number | null;
  }>(sql`
    select e.id, e.title, e.code, e.venue, e.starts_at, e.ends_at,
      e.checkin_opens_at as opens_at, e.checkin_closes_at as closes_at,
      (select json_agg(json_build_object('slug', t.slug, 'name', t.name) order by t.name)
        from event_teams et join teams t on t.id = et.team_id
        where et.event_id = e.id) as teams,
      (select count(*)::int from checkins c where c.event_id = e.id) as checkins,
      (select coalesce(sum(coalesce(et.team_size_snapshot,
          (select count(*) from team_memberships m
            join users u on u.id = m.user_id and u.deactivated_at is null
            where m.team_id = et.team_id))), 0)::int
        from event_teams et where et.event_id = e.id) as size,
      (select avg(r.stars)::float8 from ratings r where r.event_id = e.id) as rating
    from events e
    where e.deleted_at is null
    order by e.starts_at desc
  `);
  return rows.map((row) => ({
    ...row,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    opensAt: new Date(row.opens_at),
    closesAt: new Date(row.closes_at),
  }));
}

/** The event and its teams, or the 404 page. */
export async function getEvent(eventId: string) {
  if (!z.uuid().safeParse(eventId).success) notFound();
  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), isNull(events.deletedAt)));
  if (!event) notFound();
  const eventTeamList = await db
    .select({ slug: teams.slug, name: teams.name })
    .from(eventTeams)
    .innerJoin(teams, eq(teams.id, eventTeams.teamId))
    .where(eq(eventTeams.eventId, eventId))
    .orderBy(teams.name);
  return { ...event, teams: eventTeamList };
}

export function checkinState(event: { opensAt: Date; closesAt: Date }) {
  const now = new Date();
  if (now < event.opensAt) return "not open" as const;
  return now < event.closesAt ? ("open" as const) : ("closed" as const);
}

export function checkinUrl(code: string) {
  const base = process.env.APP_URL;
  if (!base) throw new Error("APP_URL is not set");
  return `${base}/checkin?code=${code}`;
}

export const METHOD_NAMES = {
  code: "Code",
  qr: "QR",
  manual: "By hand",
} as const;

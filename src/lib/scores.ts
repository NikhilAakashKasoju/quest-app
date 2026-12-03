import { sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";

export type TeamScore = {
  slug: string;
  name: string;
  /** Null until one of the team's events has closed. */
  score: number | null;
  checkins: number;
  events: number;
  members: number;
};

/** Ranked best first. Only events whose check-in has closed count. */
export async function queryTeamScores(): Promise<TeamScore[]> {
  const rows = await db.execute<{
    slug: string;
    name: string;
    score: number | null;
    checkins: number;
    events: number;
    members: number;
  }>(sql`
    with sizes as (
      select tm.team_id, count(*)::int as members
      from team_memberships tm
      join users u on u.id = tm.user_id and u.deactivated_at is null
      group by tm.team_id
    ),
    counts as (
      select event_id, team_id, count(*)::int as n
      from checkins group by event_id, team_id
    ),
    closed as (
      select et.team_id,
        e.weight,
        coalesce(c.n, 0) as attended,
        coalesce(et.team_size_snapshot, s.members, 0) as possible
      from event_teams et
      join events e on e.id = et.event_id
        and e.deleted_at is null and e.checkin_closes_at <= now()
      left join counts c on c.event_id = et.event_id and c.team_id = et.team_id
      left join sizes s on s.team_id = et.team_id
    )
    select t.slug, t.name,
      (100 * sum(closed.weight * closed.attended)
        / nullif(sum(closed.weight * closed.possible), 0))::float8 as score,
      coalesce(sum(closed.attended), 0)::int as checkins,
      count(closed.team_id)::int as events,
      coalesce(max(s.members), 0)::int as members
    from teams t
    left join closed on closed.team_id = t.id
    left join sizes s on s.team_id = t.id
    group by t.id
    order by score desc nulls last, checkins desc, t.name
  `);
  return rows.map((row) => ({ ...row }));
}

export async function getTeamScores() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 60 });
  cacheTag("scores");
  return queryTeamScores();
}

export const formatScore = (score: number | null) =>
  score === null ? "–" : score.toFixed(1);

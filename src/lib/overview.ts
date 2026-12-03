import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function getOverview() {
  const [row] = await db.execute<{
    users: number;
    active: number;
    events_today: number;
    checkins_today: number;
    deletion_requests: number;
    no_team: number;
  }>(sql`
    with today as (
      select date_trunc('day', now() at time zone 'Asia/Kolkata')
        at time zone 'Asia/Kolkata' as start
    )
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from users
        where last_active_at > now() - interval '15 minutes') as active,
      (select count(*)::int from events, today
        where deleted_at is null and starts_at >= start
          and starts_at < start + interval '1 day') as events_today,
      (select count(*)::int from checkins c
        join events e on e.id = c.event_id and e.deleted_at is null, today
        where c.created_at >= start) as checkins_today,
      (select count(*)::int from users
        where deletion_requested_at is not null) as deletion_requests,
      (select count(*)::int from users u
        where role = 'participant' and deactivated_at is null
          and not exists (select 1 from team_memberships m
            where m.user_id = u.id)) as no_team
  `);
  return row;
}

const ACTIONS: Record<string, string> = {
  "team.change": "changed a team",
  "alert.send": "sent an alert",
  "alert.remove": "removed an alert",
};

export async function getActivity() {
  const rows = await db.execute<{
    id: string;
    kind: string;
    who: string | null;
    what: string | null;
    at: string;
  }>(sql`
    select * from (
      (select id::text, 'signup' as kind, name as who, null as what, created_at as at
        from users order by created_at desc limit 20)
      union all
      (select c.id::text, 'checkin', u.name, e.title, c.created_at
        from checkins c join events e on e.id = c.event_id
        left join users u on u.id = c.user_id
        order by c.created_at desc limit 20)
      union all
      (select l.id::text, l.action, u.name,
          coalesce(l.details->>'title', p.name || ' to ' || coalesce(l.details->>'to', 'no team')), l.created_at
        from audit_log l
        left join users u on u.id = l.actor_id
        left join users p on l.target_type = 'user' and p.id::text = l.target_id
        where l.action in ('team.change', 'alert.send', 'alert.remove')
        order by l.created_at desc limit 20)
    ) feed order by at desc limit 20
  `);
  return rows.map((r) => ({
    id: `${r.kind}-${r.id}`,
    kind: r.kind,
    at: new Date(r.at),
    text:
      r.kind === "signup"
        ? `${r.who} signed up`
        : r.kind === "checkin"
          ? `${r.who ?? "Deleted account"} checked in to ${r.what}`
          : `${r.who ?? "Deleted account"} ${ACTIONS[r.kind]}${r.what ? `: ${r.what}` : ""}`,
  }));
}

/** Each team's attendance at its latest closed events, oldest first. */
export async function getTrends() {
  const rows = await db.execute<{ slug: string; percent: number }>(sql`
    select slug, percent from (
      select t.slug, e.checkin_closes_at as at,
        least(100, 100.0 * (select count(*) from checkins c
            where c.event_id = e.id and c.team_id = t.id)
          / nullif(et.team_size_snapshot, 0))::float8 as percent,
        row_number() over (partition by t.id order by e.checkin_closes_at desc) as n
      from event_teams et
      join events e on e.id = et.event_id and e.deleted_at is null
        and e.checkin_closes_at <= now()
      join teams t on t.id = et.team_id
      where et.team_size_snapshot > 0
    ) x where n <= 5 order by at
  `);
  const trends = new Map<string, number[]>();
  for (const { slug, percent } of rows) {
    trends.set(slug, [...(trends.get(slug) ?? []), percent]);
  }
  return trends;
}

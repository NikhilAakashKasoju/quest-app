import { sql } from "drizzle-orm";
import { db } from "@/db";

export type UserAlert = {
  id: string;
  title: string;
  body: string;
  priority: "normal" | "urgent";
  sentAt: string;
  read: boolean;
  dismissed: boolean;
};

/** Alerts for everyone or the user's team, since they joined. Newest first. */
export async function getUserAlerts(userId: string): Promise<UserAlert[]> {
  const rows = await db.execute<{
    id: string;
    title: string;
    body: string;
    priority: "normal" | "urgent";
    sent_at: string;
    read_at: string | null;
    dismissed_at: string | null;
  }>(sql`
    select a.id, a.title, a.body, a.priority, a.sent_at,
      r.read_at, r.dismissed_at
    from alerts a
    join users u on u.id = ${userId}
    left join team_memberships tm on tm.user_id = u.id
    left join alert_reads r on r.alert_id = a.id and r.user_id = u.id
    where a.sent_at >= u.created_at
      and (a.audience_team_ids is null or tm.team_id = any(a.audience_team_ids))
    order by a.sent_at desc
    limit 100
  `);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    priority: row.priority,
    sentAt: new Date(row.sent_at).toISOString(),
    read: row.read_at !== null,
    dismissed: row.dismissed_at !== null,
  }));
}

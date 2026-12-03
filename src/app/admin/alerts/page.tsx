import { sql } from "drizzle-orm";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { db } from "@/db";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { AlertForm } from "./alert-form";

export const metadata = { title: "Send alerts" };

async function History() {
  await requireAdmin();
  const rows = await db.execute<{
    id: string;
    title: string;
    body: string;
    priority: string;
    sent_at: string;
    sender: string | null;
    teams: string | null;
    seen: number;
    audience: number;
  }>(sql`
    select a.id, a.title, a.body, a.priority, a.sent_at, u.name as sender,
      (select string_agg(t.name, ', ' order by t.name) from teams t
        where t.id = any(a.audience_team_ids)) as teams,
      (select count(*)::int from alert_reads r where r.alert_id = a.id) as seen,
      (select count(*)::int from users p
        left join team_memberships tm on tm.user_id = p.id
        where p.deactivated_at is null and p.created_at <= a.sent_at
          and (a.audience_team_ids is null or tm.team_id = any(a.audience_team_ids))
      ) as audience
    from alerts a left join users u on u.id = a.sent_by
    order by a.sent_at desc limit 100
  `);
  return (
    <section className="flex flex-col gap-1">
      <AutoRefresh seconds={15} />
      <h2 className="font-display text-xl">History</h2>
      {rows.length === 0 && <p className="text-muted">No alerts yet.</p>}
      <ul className="flex flex-col gap-1">
        {rows.map((a) => (
          <li key={a.id} className="border-b border-muted pb-1">
            <p className="font-semibold">
              {a.priority === "urgent" && "Urgent: "}
              {a.title}
            </p>
            <p className="break-words whitespace-pre-line">{a.body}</p>
            <p className="tabular text-sm text-muted">
              {formatDateTime(new Date(a.sent_at))} · {a.teams ?? "Everyone"} ·
              seen by {a.seen} of {a.audience} ·{" "}
              {a.sender ?? "Deleted account"}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AlertsAdminPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Alerts</h1>
      <AlertForm />
      <Suspense>
        <History />
      </Suspense>
    </>
  );
}

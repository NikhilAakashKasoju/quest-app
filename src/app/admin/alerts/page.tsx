import { sql } from "drizzle-orm";
import { Suspense } from "react";
import { Badge, Empty, Meter, PageHeader, Panel } from "@/components/admin/ui";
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
    <Panel title="History" note="The latest 100" flush>
      <AutoRefresh seconds={15} />
      {rows.length === 0 && (
        <Empty icon="alerts" title="No alerts yet">
          Alerts you send appear here, with how many people have seen them.
        </Empty>
      )}
      <ul className="divide-y divide-line">
        {rows.map((a) => (
          <li
            key={a.id}
            className="grid gap-1 p-2 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-3"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1">
                {a.priority === "urgent" && <Badge tone="urgent">Urgent</Badge>}
                <span className="font-medium break-words">{a.title}</span>
              </p>
              <p className="text-sm break-words whitespace-pre-line">{a.body}</p>
              <p className="mt-0.5 text-sm text-muted">
                {formatDateTime(new Date(a.sent_at))} · {a.teams ?? "Everyone"} ·{" "}
                {a.sender ?? "Deleted account"}
              </p>
            </div>
            <div className="tabular text-sm">
              <p>
                Seen by <strong>{a.seen}</strong> of {a.audience}
              </p>
              <div className="mt-0.5">
                <Meter value={a.seen} total={a.audience} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function AlertsAdminPage() {
  return (
    <>
      <PageHeader
        title="Alerts"
        description="Shown in the app straight away, and as a notification on phones that allow it."
      />
      <AlertForm />
      <Suspense>
        <History />
      </Suspense>
    </>
  );
}

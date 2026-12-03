import { sql } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { db } from "@/db";
import { audienceFilter } from "@/lib/alerts";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { formatDateTime } from "@/lib/time";
import { AlertForm } from "./alert-form";
import { AlertHistory } from "./alert-history";

export const metadata = { title: "Send alerts" };

const AUDIENCES: [key: string, label: string][] = [
  ["", "All alerts"],
  ["everyone", "Sent to everyone"],
  ...TEAMS.map((t): [string, string] => [t.slug, t.name]),
];

type Props = PageProps<"/admin/alerts">;

async function History({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { audience: wanted } = await searchParams;
  const audience = AUDIENCES.find(([key]) => key === wanted)?.[0] ?? "";
  const only = audienceFilter(audience);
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
    total: number;
  }>(sql`
    select a.id, a.title, a.body, a.priority, a.sent_at, u.name as sender,
      (select string_agg(t.name, ', ' order by t.name) from teams t
        where t.id = any(a.audience_team_ids)) as teams,
      (select count(*)::int from alert_reads r where r.alert_id = a.id) as seen,
      (select count(*)::int from users p
        left join team_memberships tm on tm.user_id = p.id
        where p.deactivated_at is null and p.created_at <= a.sent_at
          and (a.audience_team_ids is null or tm.team_id = any(a.audience_team_ids))
      ) as audience,
      count(*) over ()::int as total
    from alerts a left join users u on u.id = a.sent_by
    ${only ? sql`where a.id in (select id from alerts where ${only})` : sql``}
    order by a.sent_at desc limit 100
  `);
  const href = (key: string) =>
    key ? `/admin/alerts?audience=${key}` : "/admin/alerts";
  return (
    <>
      <AutoRefresh seconds={15} />
      <nav aria-label="Filter alerts" className="flex flex-wrap gap-1">
        {AUDIENCES.map(([key, label]) => (
          <Link
            key={key}
            href={href(key)}
            scroll={false}
            aria-current={key === audience ? "page" : undefined}
            className={`inline-flex min-h-5.5 items-center rounded-full border px-1.5 text-sm ${key === audience ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:bg-ink/6"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <AlertHistory
        key={audience}
        audience={audience}
        audienceLabel={AUDIENCES.find(([key]) => key === audience)?.[1] ?? ""}
        total={rows[0]?.total ?? 0}
        alerts={rows.map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          urgent: a.priority === "urgent",
          sentAt: new Date(a.sent_at).toISOString(),
          note: `${formatDateTime(new Date(a.sent_at))} · ${a.teams ?? "Everyone"} · ${a.sender ?? "Deleted account"}`,
          seen: a.seen,
          audience: a.audience,
        }))}
      />
    </>
  );
}

export default function AlertsAdminPage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Alerts"
        description="Shown in the app straight away, and as a notification on phones that allow it."
      />
      <AlertForm />
      <Suspense>
        <History searchParams={searchParams} />
      </Suspense>
    </>
  );
}

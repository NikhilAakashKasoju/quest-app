import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/admin/icon";
import { Empty, PageHeader } from "@/components/admin/ui";
import { AUDIT_AREAS, type AuditArea, listAudit } from "@/lib/audit-log";
import { requireSuperAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 50;
const ICONS: Record<string, IconName> = {
  user: "people",
  team: "move",
  role: "audit",
  event: "events",
  checkin: "check",
  alert: "alerts",
  content: "content",
  export: "exports",
};

type Props = PageProps<"/admin/audit">;

async function Log({ searchParams }: Pick<Props, "searchParams">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const area = (Object.keys(AUDIT_AREAS) as AuditArea[]).find(
    (key) => key === params.area,
  );
  const rows = await listAudit(area, {
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  const href = (key?: string, n = 1) =>
    `/admin/audit?${new URLSearchParams({
      ...(key && { area: key }),
      ...(n > 1 && { page: String(n) }),
    })}`;
  const step = "inline-flex min-h-5.5 items-center gap-0.5 px-1 text-sm hover:underline";
  return (
    <>
      <nav aria-label="Filter" className="flex flex-wrap gap-1">
        {[
          ["", "Everything"],
          ...Object.entries(AUDIT_AREAS).map(([key, a]) => [key, a.label]),
        ].map(([key, label]) => {
          const current = (area ?? "") === key;
          return (
            <Link
              key={key}
              href={href(key)}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-5.5 items-center rounded-full border px-1.5 text-sm ${current ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:bg-ink/6"}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <section className="rounded-card border border-line bg-surface">
        {rows.length === 0 && (
          <Empty icon="audit" title="Nothing recorded">
            Changes admins make appear here.
          </Empty>
        )}
        <ol className="divide-y divide-line text-sm">
          {rows.slice(0, PAGE_SIZE).map((r) => (
            <li key={r.id} className="flex items-start gap-1 px-2 py-1">
              <span className="grid size-4 shrink-0 place-items-center rounded-full bg-ink/6">
                <Icon name={ICONS[r.action.split(".")[0]] ?? "audit"} className="size-2" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words">
                  <strong>{r.who}</strong> {r.text}
                </p>
                <p className="text-muted">{formatDateTime(r.at, true)}</p>
                <details>
                  <summary className="inline-flex min-h-5.5 cursor-pointer items-center text-muted underline underline-offset-4">
                    Full record
                  </summary>
                  <pre className="overflow-x-auto rounded-control bg-ink/3 p-1 text-xs whitespace-pre-wrap">
                    {r.action} · {r.target}
                    {r.details && `\n${r.details}`}
                  </pre>
                </details>
              </div>
            </li>
          ))}
        </ol>
        {(page > 1 || rows.length > PAGE_SIZE) && (
          <nav
            aria-label="Pages"
            className="flex justify-between border-t border-line px-1"
          >
            {page > 1 ? (
              <Link href={href(area, page - 1)} className={step}>
                <Icon name="left" className="size-2" />
                Newer
              </Link>
            ) : (
              <span />
            )}
            {rows.length > PAGE_SIZE && (
              <Link href={href(area, page + 1)} className={step}>
                Older
                <Icon name="right" className="size-2" />
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}

export default function AuditPage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="Audit log"
        description="Who changed what, and when. Only super admins see this."
      />
      <Suspense>
        <Log searchParams={searchParams} />
      </Suspense>
    </>
  );
}

import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { linkClass } from "@/components/button-styles";
import { db } from "@/db";
import { auditLog, users } from "@/db/schema";
import { requireSuperAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 100;
type Props = PageProps<"/admin/audit">;

async function Log({ searchParams }: Pick<Props, "searchParams">) {
  await requireSuperAdmin();
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);
  const rows = await db
    .select({
      id: auditLog.id,
      at: auditLog.createdAt,
      who: users.name,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      details: auditLog.details,
    })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.actorId))
    .orderBy(desc(auditLog.createdAt), auditLog.id)
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  return (
    <>
      <div
          role="region"
          aria-label="Audit log"
          tabIndex={0}
          className="overflow-x-auto"
        >
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-muted">
              {["When", "Who", "Action", "Target", "Details"].map((h) => (
                <th key={h} scope="col" className="p-1 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, PAGE_SIZE).map((r) => (
              <tr key={r.id} className="border-b border-muted align-top">
                <td className="p-1 whitespace-nowrap">{formatDateTime(r.at, true)}</td>
                <td className="p-1">{r.who ?? "Deleted account"}</td>
                <td className="p-1">{r.action}</td>
                <td className="p-1 break-all">
                  {r.targetType} {r.targetId}
                </td>
                <td className="p-1 break-all">
                  {r.details ? JSON.stringify(r.details) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Pages" className="flex gap-2">
        {page > 1 && (
          <Link href={`/admin/audit?page=${page - 1}`} className={linkClass}>
            Newer
          </Link>
        )}
        {rows.length > PAGE_SIZE && (
          <Link href={`/admin/audit?page=${page + 1}`} className={linkClass}>
            Older
          </Link>
        )}
      </nav>
    </>
  );
}

export default function AuditPage({ searchParams }: Props) {
  return (
    <>
      <h1 className="font-display text-3xl">Audit log</h1>
      <Suspense>
        <Log searchParams={searchParams} />
      </Suspense>
    </>
  );
}

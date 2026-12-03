import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { linkClass } from "@/components/button-styles";
import { Select } from "@/components/select";
import { db } from "@/db";
import { events } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Exports" };

const KINDS = [
  { kind: "users", label: "Users", formats: ["csv", "xlsx", "pdf"] },
  { kind: "checkins", label: "Check-ins", formats: ["csv", "xlsx"], records: true },
  { kind: "ratings", label: "Ratings & comments", formats: ["csv", "xlsx", "pdf"], records: true },
  { kind: "standings", label: "Team standings", formats: ["csv", "xlsx", "pdf"] },
  { kind: "all", label: "Full workbook", formats: ["xlsx"] },
];

async function Exports() {
  await requireAdmin();
  const list = await db
    .select({
      id: events.id,
      title: events.title,
      startsAt: events.startsAt,
      deletedAt: events.deletedAt,
    })
    .from(events)
    .orderBy(desc(events.startsAt));
  return KINDS.map(({ kind, label, formats, records }) => (
    <form
      key={kind}
      action={`/admin/exports/${kind}`}
      className="flex flex-wrap items-end gap-2 border-b border-muted pb-1"
    >
      <h2 className="flex min-h-6 w-full items-center font-semibold sm:w-24">
        {label}
      </h2>
      {records && (
        <>
          <Select
            label="Team"
            name="team"
            options={[
              ["", "All"],
              ...TEAMS.map((t) => [t.slug, t.name] as const),
            ]}
          />
          <Select
            label="Event"
            name="event"
            options={[
              ["", "All"],
              ...list.map(
                (e) =>
                  [
                    e.id,
                    `${e.title}, ${formatDateTime(e.startsAt)}${e.deletedAt ? " (deleted)" : ""}`,
                  ] as const,
              ),
            ]}
          />
        </>
      )}
      {formats.map((format) => (
        <button
          key={format}
          type="submit"
          name="format"
          value={format}
          className={`${linkClass} px-1`}
        >
          {format.toUpperCase()}
        </button>
      ))}
    </form>
  ));
}

export default function ExportsPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Exports</h1>
      <p className="text-sm text-muted">
        Every export is recorded in the audit log. To export some users only,
        filter them on the People page.
      </p>
      <Suspense>
        <Exports />
      </Suspense>
    </>
  );
}

import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/admin/icon";
import { PageHeader } from "@/components/admin/ui";
import { secondaryClass } from "@/components/button-styles";
import { Select } from "@/components/select";
import { db } from "@/db";
import { events } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Exports" };

const KINDS: {
  kind: string;
  label: string;
  text: string;
  icon: IconName;
  formats: string[];
  records?: boolean;
}[] = [
  {
    kind: "users",
    label: "Users",
    text: "Everyone's details, team and attendance. Aadhaar stays masked.",
    icon: "people",
    formats: ["csv", "xlsx", "pdf"],
  },
  {
    kind: "standings",
    label: "Team standings",
    text: "Team size, events, check-ins and score.",
    icon: "teams",
    formats: ["csv", "xlsx", "pdf"],
  },
  {
    kind: "checkins",
    label: "Check-ins",
    text: "Who came to what, when, and how they checked in.",
    icon: "check",
    formats: ["csv", "xlsx"],
    records: true,
  },
  {
    kind: "ratings",
    label: "Ratings and comments",
    text: "What people said about each event.",
    icon: "star",
    formats: ["csv", "xlsx", "pdf"],
    records: true,
  },
  {
    kind: "all",
    label: "Full workbook",
    text: "All of the above, one sheet each.",
    icon: "content",
    formats: ["xlsx"],
  },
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
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      {KINDS.map(({ kind, label, text, icon, formats, records }) => (
        <form
          key={kind}
          action={`/admin/exports/${kind}`}
          className={`flex flex-col gap-2 rounded-card border border-line bg-surface p-2 ${kind === "all" ? "lg:col-span-2" : ""}`}
        >
          <div className="flex items-start gap-1">
            <span className="grid size-5 shrink-0 place-items-center rounded-control bg-ink/6">
              <Icon name={icon} />
            </span>
            <div>
              <h2 className="font-display text-xl">{label}</h2>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </div>
          {records && (
            <div className="grid gap-1 sm:grid-cols-2">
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
            </div>
          )}
          <div className="mt-auto flex flex-wrap gap-1">
            {formats.map((format) => (
              <button
                key={format}
                type="submit"
                name="format"
                value={format}
                aria-label={`Download ${label} as ${format.toUpperCase()}`}
                className={secondaryClass}
              >
                <Icon name="exports" className="size-2" />
                {format.toUpperCase()}
              </button>
            ))}
          </div>
        </form>
      ))}
    </div>
  );
}

export default function ExportsPage() {
  return (
    <>
      <PageHeader
        title="Exports"
        description="Every download is recorded in the audit log. To export some users only, filter them on the People page."
      />
      <Suspense>
        <Exports />
      </Suspense>
    </>
  );
}

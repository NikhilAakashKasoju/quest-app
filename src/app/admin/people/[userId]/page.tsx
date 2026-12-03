import { and, desc, eq, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  deleteAccount,
  resetSessions,
  setActive,
  setAdmin,
} from "@/app/actions/people";
import {
  Avatar,
  Badge,
  Empty,
  PageHeader,
  Panel,
  TableFrame,
} from "@/components/admin/ui";
import { dangerClass, secondaryClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { TeamChip } from "@/components/team-chip";
import { db } from "@/db";
import { checkins, events, teams } from "@/db/schema";
import { METHOD_NAMES } from "@/lib/admin-events";
import {
  displayId,
  listPeople,
  parsePeopleFilter,
  ROLE_NAMES,
} from "@/lib/people";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { BulkTeamForm } from "../bulk-team-form";

export const metadata = { title: "Person" };

type Props = PageProps<"/admin/people/[userId]">;

async function PersonDetail({ params }: Pick<Props, "params">) {
  const admin = await requireAdmin();
  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();
  const [person] = await listPeople(parsePeopleFilter({}), { id: userId });
  if (!person) notFound();
  const attended = await db
    .select({
      id: checkins.id,
      title: events.title,
      team: teams.name,
      slug: teams.slug,
      method: checkins.method,
      createdAt: checkins.createdAt,
    })
    .from(checkins)
    .innerJoin(
      events,
      and(eq(events.id, checkins.eventId), isNull(events.deletedAt)),
    )
    .innerJoin(teams, eq(teams.id, checkins.teamId))
    .where(eq(checkins.userId, userId))
    .orderBy(desc(checkins.createdAt));

  const isSuper = admin.role === "super_admin";
  // The server checks the same rules again in every action.
  const canManage =
    person.id !== admin.id &&
    person.role !== "super_admin" &&
    (person.role === "participant" || isSuper);
  const rows = [
    ["Phone", person.phone],
    ["Email", person.email],
    [person.heartfulnessId ? "Heartfulness ID" : "Aadhaar", displayId(person)],
    ["Signed up", formatDateTime(person.createdAt)],
    [
      "Last active",
      person.lastActiveAt ? formatDateTime(person.lastActiveAt) : "Never",
    ],
    ...(person.deletionRequestedAt
      ? [["Deletion requested", formatDateTime(person.deletionRequestedAt)]]
      : []),
  ];
  const makeAdmin = person.role === "participant";
  const off = person.deactivatedAt !== null;
  return (
    <>
      <PageHeader
        title={person.name}
        back={{ href: "/admin/people", label: "People" }}
      />
      <div className="grid items-start gap-3 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <div className="flex flex-col items-center gap-1 text-center">
            <Avatar name={person.name} team={person.teamSlug} large />
            <div className="flex flex-wrap justify-center gap-0.5">
              {person.teamSlug && person.teamName ? (
                <TeamChip slug={person.teamSlug} name={person.teamName} />
              ) : (
                <Badge>No team</Badge>
              )}
              {person.role !== "participant" && (
                <Badge tone="strong">{ROLE_NAMES[person.role]}</Badge>
              )}
              {off && <Badge tone="urgent">Deactivated</Badge>}
            </div>
          </div>
          <dl className="mt-2 flex flex-col text-sm">
            {rows.map(([term, value]) => (
              <div key={term} className="border-t border-line py-1">
                <dt className="text-muted">{term}</dt>
                <dd className="tabular break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <div className="flex min-w-0 flex-col gap-3">
          <Panel
            title="Team"
            note="Past check-ins stay with the team they were made for."
          >
            <BulkTeamForm userId={person.id} />
          </Panel>
          <Panel
            title="Attendance"
            note={`${attended.length} ${attended.length === 1 ? "event" : "events"} attended`}
            flush
          >
            {attended.length === 0 ? (
              <Empty icon="events" title="No check-ins yet" />
            ) : (
              <TableFrame label="Attendance">
                <thead>
                  <tr>
                    {["Event", "Team", "Checked in", "How"].map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {attended.map((a) => (
                    <tr key={a.id}>
                      <td className="font-medium">{a.title}</td>
                      <td>
                        <TeamChip slug={a.slug} name={a.team} />
                      </td>
                      <td className="whitespace-nowrap">
                        {formatDateTime(a.createdAt)}
                      </td>
                      <td>{METHOD_NAMES[a.method]}</td>
                    </tr>
                  ))}
                </tbody>
              </TableFrame>
            )}
          </Panel>
          {canManage && (
            <Panel title="Account" flush>
              <ul className="divide-y divide-line">
                <AccountAction title="Sign out everywhere" text="Ends every session. They can log in again.">
                  <form action={resetSessions.bind(null, person.id)}>
                    <ConfirmButton
                      className={secondaryClass}
                      question="Sign this person out on every device?"
                    >
                      Reset sessions
                    </ConfirmButton>
                  </form>
                </AccountAction>
                {isSuper && !off && (
                <AccountAction title="Admin access" text={makeAdmin ? "Admins see all user data and manage the app." : "They return to being a participant."}>
                  <form action={setAdmin.bind(null, person.id, makeAdmin)}>
                    <ConfirmButton
                      className={secondaryClass}
                      question={makeAdmin ? "Make this person an admin? They will see all user data." : "Remove this person's admin role?"}
                    >
                      {makeAdmin ? "Make admin" : "Remove admin"}
                    </ConfirmButton>
                  </form>
                </AccountAction>
                )}
                <AccountAction title={off ? "Deactivated" : "Deactivate"} text={off ? "They can't log in until reactivated." : "They are signed out and can't log in. You can undo this."}>
                  <form action={setActive.bind(null, person.id, off)}>
                    <ConfirmButton
                      className={secondaryClass}
                      question={off ? "Reactivate this account?" : "Deactivate this account? They are signed out and can't log in."}
                    >
                      {off ? "Reactivate" : "Deactivate"}
                    </ConfirmButton>
                  </form>
                </AccountAction>
                <AccountAction title="Delete account" text="Removes personal data and ratings for good. Check-ins stay as anonymous counts.">
                  <form action={deleteAccount.bind(null, person.id)}>
                    <ConfirmButton
                      danger
                      className={dangerClass}
                      question="Delete this account? This can't be undone. Personal data and ratings are removed; check-ins stay as anonymous counts."
                    >
                      Delete account
                    </ConfirmButton>
                  </form>
                </AccountAction>
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function AccountAction({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-1 p-2">
      <div className="min-w-0 flex-1 basis-32">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {children}
    </li>
  );
}

export default function PersonPage({ params }: Props) {
  return (
    <Suspense>
      <PersonDetail params={params} />
    </Suspense>
  );
}

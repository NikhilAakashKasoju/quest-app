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
import { linkClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { db } from "@/db";
import { checkins, events, teams } from "@/db/schema";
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
    ["Team", person.teamName ?? "No team"],
    ["Phone", person.phone],
    ["Email", person.email],
    [person.heartfulnessId ? "Heartfulness ID" : "Aadhaar", displayId(person)],
    ["Role", ROLE_NAMES[person.role]],
    ["Signed up", formatDateTime(person.createdAt)],
    [
      "Last active",
      person.lastActiveAt ? formatDateTime(person.lastActiveAt) : "Never",
    ],
    ["Status", person.deactivatedAt ? "Deactivated" : "Active"],
    ...(person.deletionRequestedAt
      ? [["Deletion requested", formatDateTime(person.deletionRequestedAt)]]
      : []),
  ];
  return (
    <>
      <h1 className="font-display text-3xl break-words">{person.name}</h1>
      <dl className="grid gap-1 sm:grid-cols-2">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-muted">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <BulkTeamForm userId={person.id} />
      {canManage && (
        <div className="flex flex-wrap gap-x-3">
          <form action={resetSessions.bind(null, person.id)}>
            <ConfirmButton
              className={linkClass}
              question="Sign this person out on every device?"
            >
              Reset sessions
            </ConfirmButton>
          </form>
          <form
            action={setActive.bind(null, person.id, Boolean(person.deactivatedAt))}
          >
            <ConfirmButton
              className={linkClass}
              question={
                person.deactivatedAt
                  ? "Reactivate this account?"
                  : "Deactivate this account? They are signed out and can't log in."
              }
            >
              {person.deactivatedAt ? "Reactivate" : "Deactivate"}
            </ConfirmButton>
          </form>
          {isSuper && !person.deactivatedAt && (
            <form
              action={setAdmin.bind(
                null,
                person.id,
                person.role === "participant",
              )}
            >
              <ConfirmButton
                className={linkClass}
                question={
                  person.role === "participant"
                    ? "Make this person an admin? They will see all user data."
                    : "Remove this person's admin role?"
                }
              >
                {person.role === "participant" ? "Make admin" : "Remove admin"}
              </ConfirmButton>
            </form>
          )}
          <form action={deleteAccount.bind(null, person.id)}>
            <ConfirmButton
              className={linkClass}
              question="Delete this account? This can't be undone. Personal data and ratings are removed; check-ins stay as anonymous counts."
            >
              Delete account
            </ConfirmButton>
          </form>
        </div>
      )}
      <section>
        <h2 className="font-display text-xl">Attendance ({attended.length})</h2>
        <ul className="text-sm">
          {attended.map((a) => (
            <li key={a.id} className="border-b border-muted py-1">
              {a.title}{" "}
              <span className="text-muted">
                {a.team}, {a.method}, {formatDateTime(a.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function PersonPage({ params }: Props) {
  return (
    <Suspense>
      <PersonDetail params={params} />
    </Suspense>
  );
}

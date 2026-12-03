import { and, desc, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import {
  addCheckin,
  deleteEvent,
  openCheckin,
  removeCheckin,
} from "@/app/actions/events";
import { FindRows } from "@/components/admin/find-rows";
import { Icon } from "@/components/admin/icon";
import {
  Avatar,
  Badge,
  Empty,
  Meter,
  PageHeader,
  Panel,
  Stat,
} from "@/components/admin/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import {
  dangerClass,
  primaryClass,
  secondaryClass,
} from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { CopyButton } from "@/components/copy-button";
import { Select } from "@/components/select";
import { TeamChip } from "@/components/team-chip";
import { db } from "@/db";
import {
  checkins,
  eventTeams,
  ratings,
  teamMemberships,
  teams,
  users,
} from "@/db/schema";
import { checkinState, getEvent, METHOD_NAMES } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { formatDateTime, formatTime } from "@/lib/time";
import { AddCheckinForm } from "./add-checkin-form";

export const metadata = { title: "Event" };

type Props = PageProps<"/admin/events/[eventId]">;


async function EventDetail({ params, searchParams }: Props) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  const filter = await searchParams;
  const teamFilter = event.teams.find((t) => t.slug === filter.team)?.slug;
  const starsFilter = [1, 2, 3, 4, 5].find((n) => String(n) === filter.stars);

  const [attendees, absent, reviews, sizes] = await Promise.all([
    db
      .select({
        id: checkins.id,
        name: users.name,
        slug: teams.slug,
        team: teams.name,
        method: checkins.method,
        createdAt: checkins.createdAt,
      })
      .from(checkins)
      .innerJoin(teams, eq(teams.id, checkins.teamId))
      .leftJoin(users, eq(users.id, checkins.userId))
      .where(eq(checkins.eventId, event.id))
      .orderBy(checkins.createdAt),
    db
      .select({
        id: users.id,
        name: users.name,
        team: teams.name,
        phone: users.phone,
      })
      .from(eventTeams)
      .innerJoin(teamMemberships, eq(teamMemberships.teamId, eventTeams.teamId))
      .innerJoin(
        users,
        and(eq(users.id, teamMemberships.userId), isNull(users.deactivatedAt)),
      )
      .innerJoin(teams, eq(teams.id, teamMemberships.teamId))
      .where(
        and(
          eq(eventTeams.eventId, event.id),
          sql`not exists (select 1 from ${checkins} where ${checkins.eventId} = ${event.id} and ${checkins.userId} = ${users.id})`,
        ),
      )
      .orderBy(users.name),
    db
      .select({
        userId: ratings.userId,
        name: users.name,
        slug: teams.slug,
        team: teams.name,
        stars: ratings.stars,
        comment: ratings.comment,
      })
      .from(ratings)
      .innerJoin(users, eq(users.id, ratings.userId))
      // The team at check-in, which may differ from the team now.
      .leftJoin(
        checkins,
        and(
          eq(checkins.eventId, ratings.eventId),
          eq(checkins.userId, ratings.userId),
        ),
      )
      .leftJoin(teams, eq(teams.id, checkins.teamId))
      .where(eq(ratings.eventId, event.id))
      .orderBy(desc(ratings.updatedAt)),
    db
      .select({ slug: teams.slug, size: eventTeams.teamSizeSnapshot })
      .from(eventTeams)
      .innerJoin(teams, eq(teams.id, eventTeams.teamId))
      .where(eq(eventTeams.eventId, event.id)),
  ]);

  const state = checkinState({
    opensAt: event.checkinOpensAt,
    closesAt: event.checkinClosesAt,
  });
  const snapshots = new Map(sizes.map((s) => [s.slug, s.size]));
  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length
    : null;
  const shown = reviews.filter(
    (r) =>
      (!teamFilter || r.slug === teamFilter) &&
      (!starsFilter || r.stars === starsFilter),
  );
  const base = `/admin/events/${event.id}`;
  const size = attendees.length + absent.length;
  const byTeam = event.teams.map((team) => {
    const came = attendees.filter((a) => a.slug === team.slug).length;
    return {
      ...team,
      came,
      // Once closed, the size the scores use.
      size: snapshots.get(team.slug) ?? came + absent.filter((p) => p.team === team.name).length,
    };
  });
  return (
    <>
      {state === "open" && <AutoRefresh seconds={15} />}
      <PageHeader
        title={event.title}
        back={{ href: "/admin/events", label: "Events" }}
        description={
          <>
            <p>
              {formatDateTime(event.startsAt)} – {formatTime(event.endsAt)} ·{" "}
              {event.venue}
              {event.facilitator && ` · ${event.facilitator}`}
            </p>
            <div className="mt-1 flex flex-wrap gap-0.5">
              {event.teams.map((team) => (
                <TeamChip key={team.slug} {...team} />
              ))}
            </div>
          </>
        }
      >
        <Link href={`${base}/edit`} className={secondaryClass}>
          <Icon name="edit" className="size-2" />
          Edit
        </Link>
        <form action={deleteEvent.bind(null, event.id)}>
          <ConfirmButton
            danger
            className={dangerClass}
            question="Delete this event? This can't be undone. It stops counting, so team scores may change, and it disappears from people's attendance. Its check-ins stay in exports."
          >
            Delete event
          </ConfirmButton>
        </form>
      </PageHeader>
      <section
        aria-label="Check-in"
        className="grid gap-3 rounded-card border border-ink bg-surface p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center"
      >
        <div>
          <p className="text-sm text-muted">Check-in code</p>
          <p className="tabular text-5xl font-semibold tracking-widest">
            {event.code}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            <CopyButton text={event.code} />
            <a href={`${base}/qr.png`} download className={secondaryClass}>
              <Icon name="exports" className="size-2" />
              QR image
            </a>
            <a href={`${base}/qr.pdf`} download className={secondaryClass}>
              <Icon name="exports" className="size-2" />
              Printable QR
            </a>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 lg:border-l lg:border-line lg:pl-3">
          <div>
            {state === "open" ? (
              <Badge tone="live">Check-in open</Badge>
            ) : (
              <Badge>{state === "closed" ? "Check-in closed" : "Not open yet"}</Badge>
            )}
            <p className="mt-1">
              {formatDateTime(event.checkinOpensAt)} –{" "}
              {formatTime(event.checkinClosesAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <Link
              href={`${base}/present`}
              className={state === "open" ? primaryClass : secondaryClass}
            >
              <Icon name="screen" className="size-2" />
              Present full screen
            </Link>
            {state !== "open" && (
              <form action={openCheckin.bind(null, event.id)}>
                <ConfirmButton
                  className={primaryClass}
                  question={
                    state === "closed"
                      ? "Open check-in again? This event leaves the scores until it closes."
                      : "Open check-in now? The closing time starts counting down."
                  }
                >
                  Open check-in
                </ConfirmButton>
              </form>
            )}
          </div>
        </div>
      </section>
      <dl className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <Stat icon="check" label="Checked in" value={attendees.length} note={`of ${size} people`} />
        <Stat
          icon="people"
          label="Attendance"
          value={size ? `${Math.round((100 * attendees.length) / size)}%` : "–"}
        />
        <Stat
          icon="star"
          label="Average rating"
          value={average === null ? "–" : average.toFixed(1)}
          note="out of 5"
        />
        <Stat
          icon="content"
          label="Ratings"
          value={reviews.length}
          note={`${reviews.filter((r) => r.comment).length} with a comment`}
        />
      </dl>
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Check-ins" note={`${attendees.length} people`} flush>
          {attendees.length === 0 ? (
            <Empty icon="check" title="Nobody has checked in yet">
              Check-ins appear here as they happen.
            </Empty>
          ) : (
            <FindRows label="Find in check-ins">
              <div className="max-h-[32rem] overflow-y-auto" tabIndex={0} role="region" aria-label="Check-ins">
                <ul className="divide-y divide-line text-sm">
                  {attendees.map((a) => (
                    <li
                      key={a.id}
                      data-find={`${a.name ?? ""} ${a.team}`}
                      className="flex items-center gap-1 px-2 py-1 [&[hidden]]:hidden"
                    >
                      <Avatar name={a.name ?? "?"} team={a.slug} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium break-words">
                          {a.name ?? "Deleted account"}
                        </span>
                        <span className="text-muted">
                          {a.team} · {METHOD_NAMES[a.method]} ·{" "}
                          {formatTime(a.createdAt)}
                        </span>
                      </span>
                      <form action={removeCheckin.bind(null, event.id, a.id)}>
                        <ConfirmButton
                          className="min-h-5.5 cursor-pointer px-1 underline underline-offset-4"
                          question={`Remove the check-in for ${a.name ?? "this deleted account"}?`}
                          label={`Remove the check-in for ${a.name ?? "this deleted account"}`}
                        >
                          Remove
                        </ConfirmButton>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            </FindRows>
          )}
        </Panel>
        <div className="flex min-w-0 flex-col gap-3">
          <Panel title="By team">
            <ul className="tabular flex flex-col gap-1 text-sm">
              {byTeam.map((team) => (
                <li key={team.slug}>
                  <p className="flex justify-between gap-1">
                    <span>{team.name}</span>
                    <span>
                      <strong>{team.came}</strong> of {team.size}
                    </span>
                  </p>
                  <div className="mt-0.5">
                    <Meter value={team.came} total={team.size} team={team.slug} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel
            title="Add by hand"
            note="For a phone that isn't working. Recorded in the audit log."
          >
            <AddCheckinForm
              key={attendees.length}
              action={addCheckin.bind(null, event.id)}
              people={absent}
            />
          </Panel>
        </div>
      </div>
      <Panel title="Ratings and comments" flush>
        {average === null ? (
          <Empty icon="star" title="No ratings yet">
            People can rate for 24 hours after checking in.
          </Empty>
        ) : (
          <div className="grid lg:grid-cols-[18rem_minmax(0,1fr)]">
            <div className="flex flex-col gap-2 border-b border-line p-2 lg:border-r lg:border-b-0">
              <p>
                <span className="tabular font-display text-5xl">
                  {average.toFixed(1)}
                </span>{" "}
                <span className="text-muted">out of 5</span>
              </p>
              <ul className="tabular flex flex-col gap-1 text-sm">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const n = reviews.filter((r) => r.stars === stars).length;
                  return (
                    <li key={stars} className="flex items-center gap-1">
                      <span className="w-7 whitespace-nowrap">
                        {stars} {stars === 1 ? "star" : "stars"}
                      </span>
                      <Meter value={n} total={reviews.length} />
                      <span className="w-3 text-right">{n}</span>
                    </li>
                  );
                })}
              </ul>
              <form className="flex flex-col gap-1">
                <Select
                  label="Team"
                  name="team"
                  defaultValue={teamFilter ?? ""}
                  options={[
                    ["", "All"],
                    ...event.teams.map((t) => [t.slug, t.name] as const),
                  ]}
                />
                <Select
                  label="Stars"
                  name="stars"
                  defaultValue={starsFilter ? String(starsFilter) : ""}
                  options={[
                    ["", "All"],
                    ...[5, 4, 3, 2, 1].map((n) => [String(n), String(n)] as const),
                  ]}
                />
                <button type="submit" className={secondaryClass}>
                  Filter
                </button>
              </form>
            </div>
            <ul className="divide-y divide-line text-sm">
              {shown.length === 0 && (
                <li className="p-2 text-muted">No ratings match.</li>
              )}
              {shown.map((r) => (
                <li key={r.userId} className="flex flex-col gap-0.5 p-2">
                  <p className="flex flex-wrap items-center gap-1">
                    <span className="font-medium">{r.name}</span>
                    {r.slug && r.team && <TeamChip slug={r.slug} name={r.team} />}
                    <span className="flex">
                      <span className="sr-only">{r.stars} out of 5</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Icon
                          key={n}
                          name="star"
                          className={`size-2 ${n <= r.stars ? "fill-current" : "opacity-40"}`}
                        />
                      ))}
                    </span>
                  </p>
                  {r.comment && (
                    <p className="break-words whitespace-pre-line">{r.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </>
  );
}

export default function EventDetailPage({ params, searchParams }: Props) {
  return (
    <Suspense>
      <EventDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

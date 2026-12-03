import { and, desc, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import {
  addCheckin,
  deleteEvent,
  openCheckin,
  removeCheckin,
} from "@/app/actions/events";
import { buttonClass, linkClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { CopyButton } from "@/components/copy-button";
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
import { checkinState, getEvent } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { formatDateTime, formatTime } from "@/lib/time";
import { AddCheckinForm } from "./add-checkin-form";

export const metadata = { title: "Event" };

type Props = PageProps<"/admin/events/[eventId]">;

const selectClass =
  "min-h-6 rounded-control border border-muted bg-surface px-1";

async function EventDetail({ params, searchParams }: Props) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  const filter = await searchParams;
  const teamFilter = event.teams.find((t) => t.slug === filter.team)?.slug;
  const starsFilter = [1, 2, 3, 4, 5].find((n) => String(n) === filter.stars);

  const [attendees, absent, reviews] = await Promise.all([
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
  ]);

  const state = checkinState({
    opensAt: event.checkinOpensAt,
    closesAt: event.checkinClosesAt,
  });
  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length
    : null;
  const shown = reviews.filter(
    (r) =>
      (!teamFilter || r.slug === teamFilter) &&
      (!starsFilter || r.stars === starsFilter),
  );
  const base = `/admin/events/${event.id}`;

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl">{event.title}</h1>
        <p>
          {formatDateTime(event.startsAt)} – {formatTime(event.endsAt)} ·{" "}
          {event.venue}
          {event.facilitator && ` · ${event.facilitator}`}
        </p>
        <div className="flex flex-wrap gap-0.5">
          {event.teams.map((team) => (
            <TeamChip key={team.slug} {...team} />
          ))}
        </div>
      </header>

      <section
        aria-label="Check-in"
        className="flex flex-col gap-1 rounded-card border border-muted p-2"
      >
        <p className="tabular text-5xl font-semibold tracking-widest">
          {event.code}
        </p>
        <div className="flex flex-wrap gap-x-3">
          <CopyButton text={event.code} />
          <a href={`${base}/qr.png`} download className={linkClass}>
            QR image (PNG)
          </a>
          <a href={`${base}/qr.pdf`} download className={linkClass}>
            Printable QR (PDF)
          </a>
          <Link href={`${base}/present`} className={linkClass}>
            Present full screen
          </Link>
        </div>
        <p>
          Check-in is {state}: {formatDateTime(event.checkinOpensAt)} –{" "}
          {formatTime(event.checkinClosesAt)}
        </p>
        {state !== "open" && (
          <form action={openCheckin.bind(null, event.id)} className="max-w-xs">
            <ConfirmButton
              className={buttonClass}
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
      </section>

      <div className="flex flex-wrap gap-x-3">
        <Link href={`${base}/edit`} className={linkClass}>
          Edit event
        </Link>
        <form action={deleteEvent.bind(null, event.id)}>
          <ConfirmButton
            className={linkClass}
            question="Delete this event? This can't be undone. It stops counting, so team scores may change, and it disappears from people's attendance. Its check-ins stay in exports."
          >
            Delete event
          </ConfirmButton>
        </form>
      </div>

      <section className="flex flex-col gap-1">
        <h2 className="font-display text-xl">Check-ins ({attendees.length})</h2>
        <AddCheckinForm
          key={attendees.length}
          action={addCheckin.bind(null, event.id)}
          people={absent}
        />
        <ul className="text-sm">
          {attendees.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center gap-x-2 border-b border-muted"
            >
              <span className="min-w-20">{a.name ?? "Deleted account"}</span>
              <TeamChip slug={a.slug} name={a.team} />
              <span className="text-muted">
                {a.method}, {formatDateTime(a.createdAt)}
              </span>
              <form action={removeCheckin.bind(null, event.id, a.id)}>
                <ConfirmButton
                  className={linkClass}
                  question={`Remove the check-in for ${a.name ?? "this deleted account"}?`}
                >
                  Remove
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-1">
        <h2 className="font-display text-xl">Ratings ({reviews.length})</h2>
        {average !== null && (
          <>
            <p className="tabular">Average {average.toFixed(1)} out of 5</p>
            <ul className="tabular max-w-xs text-sm">
              {[5, 4, 3, 2, 1].map((stars) => {
                const n = reviews.filter((r) => r.stars === stars).length;
                return (
                  <li key={stars} className="flex items-center gap-1">
                    <span className="w-3">{stars} ★</span>
                    <span
                      aria-hidden="true"
                      className="h-1 flex-1 rounded-control border border-muted"
                    >
                      <span
                        className="block h-full rounded-control bg-ink"
                        style={{ width: `${(100 * n) / reviews.length}%` }}
                      />
                    </span>
                    <span className="w-4 text-right">{n}</span>
                  </li>
                );
              })}
            </ul>
            <form className="flex flex-wrap items-end gap-1 text-sm">
              <label className="flex flex-col">
                Team
                <select
                  name="team"
                  defaultValue={teamFilter ?? ""}
                  className={selectClass}
                >
                  <option value="">All</option>
                  {event.teams.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col">
                Stars
                <select
                  name="stars"
                  defaultValue={starsFilter ?? ""}
                  className={selectClass}
                >
                  <option value="">All</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className={linkClass}>
                Filter
              </button>
            </form>
            <ul className="flex flex-col gap-1">
              {shown.map((r) => (
                <li
                  key={r.userId}
                  className="border-b border-muted pb-1 text-sm"
                >
                  <span className="font-semibold">{r.name}</span>{" "}
                  {r.slug && r.team && <TeamChip slug={r.slug} name={r.team} />}{" "}
                  {r.stars} ★
                  {r.comment && (
                    <p className="break-words whitespace-pre-line">
                      {r.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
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

import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/admin/icon";
import {
  Badge,
  Empty,
  Meter,
  PageHeader,
  Panel,
  Stat,
  TableFrame,
} from "@/components/admin/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { primaryClass, secondaryClass } from "@/components/button-styles";
import { Emblem } from "@/components/emblem";
import { HexagonLeaderboard } from "@/components/hexagon-leaderboard";
import { checkinState, listEvents } from "@/lib/admin-events";
import { getActivity, getOverview } from "@/lib/overview";
import { formatScore, getTeamScores } from "@/lib/scores";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { formatDateTime, formatTime } from "@/lib/time";

export const metadata = { title: "Overview" };

type Event = Awaited<ReturnType<typeof listEvents>>[number];

const ACTIVITY_ICONS: Record<string, IconName> = {
  signup: "signup",
  checkin: "check",
  "team.change": "move",
  "alert.send": "alerts",
  "alert.remove": "alerts",
};

/** The event that matters now: check-in open, or the next to open. */
function NowPanel({ event, live }: { event: Event; live: boolean }) {
  return (
    <section
      aria-label={live ? "Check-in open now" : "Next event"}
      className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ink bg-surface p-3"
    >
      <div className="min-w-0 flex-1 basis-32">
        {live ? <Badge tone="live">Check-in open</Badge> : <Badge>Up next</Badge>}
        <h2 className="mt-1 font-display text-3xl break-words">{event.title}</h2>
        <p className="text-muted">
          {event.venue} ·{" "}
          {live
            ? `closes at ${formatTime(event.closesAt)}`
            : `${formatDateTime(event.startsAt)} – ${formatTime(event.endsAt)}`}
        </p>
      </div>
      {live && (
        <div className="min-w-20">
          <p className="tabular">
            <span className="font-display text-4xl">{event.checkins}</span>{" "}
            <span className="text-muted">of {event.size} checked in</span>
          </p>
          <div className="mt-1">
            <Meter value={event.checkins} total={event.size} />
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        <Link href={`/admin/events/${event.id}/present`} className={primaryClass}>
          <Icon name="screen" className="size-2" />
          Show code
        </Link>
        <Link href={`/admin/events/${event.id}`} className={secondaryClass}>
          Manage event
        </Link>
      </div>
    </section>
  );
}

async function Overview() {
  await requireAdmin();
  const [totals, scores, activity, events] = await Promise.all([
    getOverview(),
    getTeamScores(),
    getActivity(),
    listEvents(),
  ]);
  const live = events.filter((e) => checkinState(e) === "open");
  const next = events.filter((e) => checkinState(e) === "not open").at(-1);
  const waiting = [
    {
      count: totals.deletion_requests,
      href: "/admin/people?status=deletion",
      text: "asked for their account to be deleted",
    },
    {
      count: totals.no_team,
      href: "/admin/people?team=none&role=participant",
      text: "not in a team",
    },
  ].filter((w) => w.count > 0);
  return (
    <>
      <AutoRefresh seconds={15} />
      {waiting.map((w) => (
        <Link
          key={w.href}
          href={w.href}
          className="-mb-1 flex min-h-6 items-center gap-1 rounded-card border border-urgent bg-surface px-2 py-1 hover:bg-ink/3"
        >
          <Icon name="alert" className="size-2.5 text-urgent-text" />
          <span className="flex-1">
            <strong className="tabular">
              {w.count} {w.count === 1 ? "person" : "people"}
            </strong>{" "}
            {w.text}
          </span>
          <span className="text-sm underline underline-offset-4">Review</span>
        </Link>
      ))}
      {live.length > 0
        ? live.map((e) => <NowPanel key={e.id} event={e} live />)
        : next && <NowPanel event={next} live={false} />}
      <dl className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <Stat icon="people" label="Registered" value={totals.users} />
        <Stat
          icon="phone"
          label="Active now"
          value={totals.active}
          note="In the last 15 minutes"
        />
        <Stat icon="events" label="Events today" value={totals.events_today} />
        <Stat icon="check" label="Check-ins today" value={totals.checkins_today} />
      </dl>
      <Panel title="Standings" note="Scores out of 100, adjusted for team size">
        <div className="grid items-center gap-4 xl:grid-cols-[26rem_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-md text-center">
            <HexagonLeaderboard scores={scores} />
          </div>
          <TableFrame label="Standings">
            <thead>
              <tr>
                <th scope="col">Team</th>
                <th scope="col" className="w-full">
                  Score
                </th>
                <th scope="col" className="text-right">
                  Members
                </th>
                <th scope="col" className="text-right">
                  Check-ins
                </th>
              </tr>
            </thead>
            <tbody className="tabular">
              {scores.map((s) => {
                const team = TEAMS.find((t) => t.slug === s.slug);
                return (
                  <tr key={s.slug}>
                    <td className="font-medium whitespace-nowrap">
                      <Link
                        href={`/admin/people?team=${s.slug}`}
                        className="flex min-h-5.5 items-center gap-1 hover:underline"
                      >
                        {team && <Emblem team={team.slug} className="size-4 shrink-0" />}
                        {s.name}
                      </Link>
                    </td>
                    <td>
                      <div className="flex min-w-16 items-center gap-1">
                        <span className="w-7 shrink-0 font-display text-xl">
                          {formatScore(s.score)}
                        </span>
                        <Meter value={s.score ?? 0} total={100} team={s.slug} />
                      </div>
                    </td>
                    <td className="text-right">{s.members}</td>
                    <td className="text-right">{s.checkins}</td>
                  </tr>
                );
              })}
            </tbody>
          </TableFrame>
        </div>
      </Panel>
      <Panel title="Recent activity" note="Updates every 15 seconds" flush>
        {activity.length === 0 && (
          <Empty icon="overview" title="Nothing yet">
            Sign-ups, check-ins, team moves and alerts appear here.
          </Empty>
        )}
        <ul className="py-1 text-sm lg:columns-2 lg:gap-0">
          {activity.map((item) => (
            <li
              key={item.id}
              className="flex break-inside-avoid items-start gap-1 px-2 py-1"
            >
              <span className="grid size-4 shrink-0 place-items-center rounded-full bg-ink/6">
                <Icon name={ACTIVITY_ICONS[item.kind] ?? "check"} className="size-2" />
              </span>
              <span className="min-w-0">
                <span className="block break-words">{item.text}</span>
                <span className="text-muted">{formatDateTime(item.at)}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" description="What is happening right now.">
        <Link href="/admin/alerts" className={secondaryClass}>
          <Icon name="alerts" className="size-2" />
          Send alert
        </Link>
        <Link href="/admin/events/new" className={primaryClass}>
          <Icon name="plus" className="size-2" />
          New event
        </Link>
      </PageHeader>
      <Suspense>
        <Overview />
      </Suspense>
    </>
  );
}

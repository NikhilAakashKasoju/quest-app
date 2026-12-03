import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/admin/icon";
import { Badge, Empty, Meter, PageHeader, Panel } from "@/components/admin/ui";
import { primaryClass, secondaryClass } from "@/components/button-styles";
import { CopyButton } from "@/components/copy-button";
import { TeamChip } from "@/components/team-chip";
import { checkinState, listEvents } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";
import { dateParts, formatTime } from "@/lib/time";

export const metadata = { title: "Manage events" };

type Event = Awaited<ReturnType<typeof listEvents>>[number];

function EventRow({ event }: { event: Event }) {
  const state = checkinState(event);
  const date = dateParts(event.startsAt);
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2 p-2 xl:grid-cols-[3.5rem_minmax(0,1fr)_9rem_11rem_auto] xl:items-center">
      <div className="flex flex-col items-center self-start rounded-control bg-ink/6 py-1 text-center">
        <span className="text-xs text-muted">{date.month}</span>
        <span className="tabular font-display text-2xl leading-tight">
          {date.day}
        </span>
        <span className="text-xs text-muted">{date.weekday}</span>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1">
          <h3 className="min-w-0 text-base font-medium break-words">
            <Link
              href={`/admin/events/${event.id}`}
              className="inline-flex min-h-5.5 items-center hover:underline"
            >
              {event.title}
            </Link>
          </h3>
          {state === "open" && <Badge tone="live">Check-in open</Badge>}
        </div>
        <p className="text-sm text-muted">
          {formatTime(event.startsAt)} – {formatTime(event.endsAt)} · {event.venue}
        </p>
        <div className="mt-0.5 flex flex-wrap gap-0.5">
          {event.teams.length === TEAMS.length ? (
            <Badge>All teams</Badge>
          ) : (
            event.teams.map((team) => <TeamChip key={team.slug} {...team} />)
          )}
        </div>
      </div>
      <div className="col-start-2 xl:col-start-auto">
        <p className="text-xs text-muted">Code</p>
        <p className="tabular text-xl font-semibold tracking-wider">{event.code}</p>
      </div>
      <div className="col-start-2 xl:col-start-auto">
        <p className="tabular flex justify-between gap-1 text-sm">
          <span>
            <strong>{event.checkins}</strong> of {event.size}
          </span>
          {event.rating !== null && (
            <span className="inline-flex items-center gap-0.5">
              <Icon name="star" className="size-2" />
              <span className="sr-only">Average rating</span>
              {event.rating.toFixed(1)}
            </span>
          )}
        </p>
        <div className="mt-0.5">
          <Meter value={event.checkins} total={event.size} />
        </div>
        <p className="mt-0.5 text-xs text-muted">checked in</p>
      </div>
      <div className="col-start-2 flex flex-wrap gap-1 xl:col-start-auto xl:justify-end">
        <CopyButton text={event.code} />
        <a
          href={`/admin/events/${event.id}/qr.png`}
          download
          aria-label={`Download the QR code for ${event.title}`}
          className={secondaryClass}
        >
          <Icon name="exports" className="size-2" />
          QR
        </a>
      </div>
    </li>
  );
}

async function EventList() {
  await requireAdmin();
  const list = await listEvents();
  if (!list.length) {
    return (
      <Panel>
        <Empty icon="events" title="No events yet">
          <p>Create the first one. Its code and QR are made for you.</p>
        </Empty>
      </Panel>
    );
  }
  const state = (name: ReturnType<typeof checkinState>) =>
    list.filter((e) => checkinState(e) === name);
  return [
    { title: "Open now", items: state("open") },
    // The soonest first.
    { title: "Upcoming", items: state("not open").reverse() },
    { title: "Past", items: state("closed") },
  ]
    .filter((group) => group.items.length > 0)
    .map((group) => (
      <Panel
        key={group.title}
        title={group.title}
        note={`${group.items.length} ${group.items.length === 1 ? "event" : "events"}`}
        flush
      >
        <ul className="divide-y divide-line">
          {group.items.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </ul>
      </Panel>
    ));
}

export default function AdminEventsPage() {
  return (
    <>
      <PageHeader
        title="Events"
        description="Every session, its check-in code and who came."
      >
        <Link href="/admin/events/new" className={primaryClass}>
          <Icon name="plus" className="size-2" />
          New event
        </Link>
      </PageHeader>
      <Suspense>
        <EventList />
      </Suspense>
    </>
  );
}

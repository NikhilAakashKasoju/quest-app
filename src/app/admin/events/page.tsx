import Link from "next/link";
import { Suspense } from "react";
import { buttonClass, linkClass } from "@/components/button-styles";
import { CopyButton } from "@/components/copy-button";
import { TeamChip } from "@/components/team-chip";
import { checkinState, listEvents } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Manage events" };

async function EventList() {
  await requireAdmin();
  const list = await listEvents();
  if (!list.length) return <p className="text-muted">No events yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-muted">
            {["Event", "Teams", "Code", "QR", "Check-ins", "Rating"].map((h) => (
              <th key={h} scope="col" className="p-1 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((event) => (
            <tr key={event.id} className="border-b border-muted align-top">
              <td className="p-1">
                <Link href={`/admin/events/${event.id}`} className={linkClass}>
                  {event.title}
                </Link>
                <div className="whitespace-nowrap">
                  {formatDateTime(event.startsAt)}
                </div>
                <div className="text-muted">Check-in {checkinState(event)}</div>
              </td>
              <td className="p-1">
                <div className="flex flex-wrap gap-0.5">
                  {event.teams.map((team) => (
                    <TeamChip key={team.slug} {...team} />
                  ))}
                </div>
              </td>
              <td className="tabular p-1">
                <div className="text-lg font-semibold">{event.code}</div>
                <CopyButton text={event.code} />
              </td>
              <td className="p-1">
                <a
                  href={`/admin/events/${event.id}/qr.png`}
                  download
                  className={linkClass}
                >
                  PNG
                </a>
              </td>
              <td className="tabular p-1">
                {event.checkins} / {event.size}
              </td>
              <td className="tabular p-1">
                {event.rating === null ? "–" : event.rating.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminEventsPage() {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-3xl">Events</h1>
        <div>
          <Link href="/admin/events/new" className={buttonClass}>
            New event
          </Link>
        </div>
      </div>
      <Suspense>
        <EventList />
      </Suspense>
    </>
  );
}

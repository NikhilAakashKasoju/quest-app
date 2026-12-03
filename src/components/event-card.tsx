import Image from "next/image";
import Link from "next/link";
import type { EventStatus, getParticipantEvents } from "@/lib/participant-events";
import { formatDateTime, formatTime } from "@/lib/time";
import { linkClass } from "./button-styles";

const STATUS: Record<EventStatus, string> = {
  upcoming: "Upcoming",
  open: "Check-in open now",
  attended: "✓ Attended",
  missed: "Missed",
  closed: "Closed",
};

type CardEvent = Pick<
  Awaited<ReturnType<typeof getParticipantEvents>>[number],
  | "id"
  | "title"
  | "description"
  | "venue"
  | "facilitator"
  | "coverUrl"
  | "startsAt"
  | "endsAt"
  | "canRate"
  | "ratedAt"
> & { status: EventStatus };

export type { CardEvent };

export function EventCard({
  event,
  preview = false,
  bare = false,
}: {
  event: CardEvent;
  /** Hides actions, for admins viewing as a team */
  preview?: boolean;
  /** Without its frame, on the Events path */
  bare?: boolean;
}) {
  return (
    <article
      className={`flex w-full flex-col items-center gap-0.5 ${bare ? "bg-surface px-2 pb-1" : "rounded-card border border-line p-2"}`}
    >
      {event.coverUrl && (
        <Image
          src={event.coverUrl}
          alt=""
          width={400}
          height={160}
          unoptimized
          className="mb-1 h-20 w-full rounded-control object-cover"
        />
      )}
      <h3 className="font-display text-2xl">{event.title}</h3>
      <p className="text-sm">
        {formatDateTime(event.startsAt)} – {formatTime(event.endsAt)}
      </p>
      <p className="text-sm">
        {event.venue}
        {event.facilitator && ` · ${event.facilitator}`}
      </p>
      {event.description && (
        <p className="text-sm whitespace-pre-line text-muted">
          {event.description}
        </p>
      )}
      <p
        className={`text-sm font-semibold ${event.status === "missed" ? "text-muted" : "text-[var(--c-text)]"}`}
      >
        {STATUS[event.status]}
      </p>
      {event.status === "open" && !preview && (
        <Link href="/checkin" className={linkClass}>
          Check in
        </Link>
      )}
      {event.canRate && (
        <Link href={`/rate/${event.id}`} className={linkClass}>
          {event.ratedAt ? "Edit rating" : "Rate this"}
        </Link>
      )}
    </article>
  );
}

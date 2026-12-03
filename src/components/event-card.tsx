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

export function EventCard({
  event,
  preview = false,
}: {
  event: CardEvent;
  /** Hides actions, for admins viewing as a team */
  preview?: boolean;
}) {
  return (
    <article className="flex w-full flex-col items-center gap-0.5 rounded-card border border-muted p-2">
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
      <h3 className="font-display text-xl">{event.title}</h3>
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
      <p className="text-sm font-semibold">{STATUS[event.status]}</p>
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

import { hexagon } from "@/lib/hexagon";
import { type CardEvent, EventCard } from "./event-card";

/** Events along one centred line, each with a hexagon showing its status. */
export function EventPath({ events }: { events: CardEvent[] }) {
  if (events.length === 0) return null;
  return (
    <ol className="relative flex flex-col gap-3 before:absolute before:inset-y-2 before:left-1/2 before:w-px before:bg-line">
      {events.map((event) => (
        <li key={event.id} className="relative flex flex-col items-center">
          <svg
            viewBox="-14 -14 28 28"
            aria-hidden="true"
            className="size-5"
            fill="none"
            stroke={
              event.status === "missed" ? "var(--text-muted)" : "var(--c)"
            }
            strokeWidth={event.status === "open" ? 2.5 : 1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon
              points={hexagon(12)}
              fill={event.status === "attended" ? "var(--c)" : "var(--base)"}
            />
            {event.status === "attended" && (
              <path d="m-5 0 3.5 3.500L5-3.500" stroke="var(--c-on)" />
            )}
            {event.status === "open" && (
              <polygon points={hexagon(5)} fill="var(--c)" stroke="none" />
            )}
          </svg>
          <EventCard event={event} bare />
        </li>
      ))}
    </ol>
  );
}

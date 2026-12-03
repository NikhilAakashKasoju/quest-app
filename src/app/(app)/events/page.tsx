import { Suspense } from "react";
import { EventPath } from "@/components/event-path";
import { getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";

export const metadata = { title: "Events" };

async function Events() {
  const user = await requireUser();
  const list = await getParticipantEvents(user.id);
  const isCurrent = (e: (typeof list)[number]) =>
    e.status === "open" ||
    e.status === "upcoming" ||
    (e.status === "attended" && e.endsAt > new Date());
  const current = list.filter(isCurrent);
  const past = list.filter((e) => !isCurrent(e)).reverse();
  return (
    <div
      className="flex w-full flex-col gap-4"
      style={teamStyle(user.team?.slug)}
    >
      {[
        { title: "Upcoming", items: current, empty: "No upcoming events." },
        { title: "Past", items: past, empty: "No past events yet." },
      ].map((section) => (
        <section key={section.title} className="flex w-full flex-col gap-2">
          <h2 className="font-display text-xl">{section.title}</h2>
          {section.items.length === 0 && (
            <p className="text-muted">{section.empty}</p>
          )}
          <EventPath events={section.items} />
        </section>
      ))}
    </div>
  );
}

export default function EventsPage() {
  return (
    <>
      <h1 className="font-display text-4xl">Events</h1>
      <Suspense>
        <Events />
      </Suspense>
    </>
  );
}

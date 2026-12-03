import { Suspense } from "react";
import { EventCard } from "@/components/event-card";
import { getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";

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
    <>
      {[
        { title: "Upcoming", items: current, empty: "No upcoming events." },
        { title: "Past", items: past, empty: "No past events yet." },
      ].map((section) => (
        <section key={section.title} className="flex w-full flex-col gap-2">
          <h2 className="font-display text-xl">{section.title}</h2>
          {section.items.length === 0 && (
            <p className="text-muted">{section.empty}</p>
          )}
          {section.items.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </section>
      ))}
    </>
  );
}

export default function EventsPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Events</h1>
      <Suspense>
        <Events />
      </Suspense>
    </>
  );
}

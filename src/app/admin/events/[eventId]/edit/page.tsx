import { Suspense } from "react";
import { updateEvent } from "@/app/actions/events";
import { getEvent } from "@/lib/admin-events";
import { requireAdmin } from "@/lib/session";
import { toIstInput } from "@/lib/time";
import { EventForm } from "../../event-form";

export const metadata = { title: "Edit event" };

type Props = PageProps<"/admin/events/[eventId]/edit">;

async function EditEvent({ params }: Pick<Props, "params">) {
  await requireAdmin();
  const event = await getEvent((await params).eventId);
  return (
    <EventForm
      action={updateEvent.bind(null, event.id)}
      values={{
        title: event.title,
        description: event.description ?? "",
        venue: event.venue,
        facilitator: event.facilitator ?? "",
        startsAt: toIstInput(event.startsAt),
        endsAt: toIstInput(event.endsAt),
        windowMinutes: Math.round(
          (event.checkinClosesAt.getTime() - event.checkinOpensAt.getTime()) /
            60_000,
        ),
        weight: event.weight,
        teams: event.teams.map((t) => t.slug),
        hasCover: event.coverUrl !== null,
      }}
    />
  );
}

export default function EditEventPage({ params }: Props) {
  return (
    <>
      <h1 className="font-display text-3xl">Edit event</h1>
      <Suspense>
        <EditEvent params={params} />
      </Suspense>
    </>
  );
}

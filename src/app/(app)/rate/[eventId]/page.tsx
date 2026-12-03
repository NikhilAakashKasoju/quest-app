import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RatingForm } from "@/components/rating-form";
import { db } from "@/db";
import { ratings } from "@/db/schema";
import { getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";

export const metadata = { title: "Rate event" };

async function Rate({ params }: Pick<PageProps<"/rate/[eventId]">, "params">) {
  const { eventId } = await params;
  const user = await requireUser();
  const event = (await getParticipantEvents(user.id)).find(
    (e) => e.id === eventId,
  );
  if (!event?.checkedInAt) notFound();
  if (!event.canRate) return <p>This event can no longer be rated.</p>;
  const [rating] = await db
    .select({ stars: ratings.stars, comment: ratings.comment })
    .from(ratings)
    .where(and(eq(ratings.eventId, event.id), eq(ratings.userId, user.id)));
  return (
    <div
      className="flex w-full flex-col items-center gap-3"
      style={teamStyle(user.team?.slug)}
    >
      <p>{event.title}</p>
      <RatingForm
        eventId={event.id}
        initialStars={rating?.stars}
        initialComment={rating?.comment ?? ""}
      />
    </div>
  );
}

export default function RatePage({ params }: PageProps<"/rate/[eventId]">) {
  return (
    <>
      <h1 className="font-display text-4xl">Rate this event</h1>
      <Suspense>
        <Rate params={params} />
      </Suspense>
    </>
  );
}

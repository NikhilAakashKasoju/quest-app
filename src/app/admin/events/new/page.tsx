import { Suspense } from "react";
import { createEvent } from "@/app/actions/events";
import { requireAdmin } from "@/lib/session";
import { EventForm } from "../event-form";

export const metadata = { title: "New event" };

async function NewEvent() {
  await requireAdmin();
  return <EventForm action={createEvent} />;
}

export default function NewEventPage() {
  return (
    <>
      <h1 className="font-display text-3xl">New event</h1>
      <Suspense>
        <NewEvent />
      </Suspense>
    </>
  );
}

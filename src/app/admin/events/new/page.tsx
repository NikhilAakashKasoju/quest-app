import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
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
      <PageHeader
        title="New event"
        description="The check-in code and QR are made when you save."
        back={{ href: "/admin/events", label: "Events" }}
      />
      <Suspense>
        <NewEvent />
      </Suspense>
    </>
  );
}

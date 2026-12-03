import { Suspense } from "react";
import { getSafety } from "@/lib/content";
import { requireUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";
import { formatDateTime } from "@/lib/time";
import { SafetySections } from "./safety-sections";
import { SaveOffline } from "./save-offline";

export const metadata = { title: "Safety & Protocols" };

async function Safety() {
  const user = await requireUser();
  const safety = await getSafety();
  if (!safety) return <p className="text-muted">Nothing has been added yet.</p>;
  return (
    <div
      className="flex w-full flex-col items-center gap-3"
      style={teamStyle(user.team?.slug)}
    >
      <SafetySections doc={safety.doc} />
      <p className="text-sm text-muted">
        Last updated {formatDateTime(safety.updatedAt)}
      </p>
      <SaveOffline />
    </div>
  );
}

export default function SafetyPage() {
  return (
    <>
      <h1 className="font-display text-4xl">Safety &amp; Protocols</h1>
      <Suspense>
        <Safety />
      </Suspense>
    </>
  );
}

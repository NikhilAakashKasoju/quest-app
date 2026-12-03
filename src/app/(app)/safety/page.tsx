import { Suspense } from "react";
import { RichText } from "@/components/rich-text";
import { getSafety } from "@/lib/content";
import { requireUser } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { SaveOffline } from "./save-offline";

export const metadata = { title: "Safety & Protocols" };

async function Safety() {
  await requireUser();
  const safety = await getSafety();
  if (!safety) return <p className="text-muted">Nothing has been added yet.</p>;
  return (
    <>
      <RichText doc={safety.doc} />
      <p className="text-sm text-muted">
        Last updated {formatDateTime(safety.updatedAt)}
      </p>
      <SaveOffline />
    </>
  );
}

export default function SafetyPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Safety &amp; Protocols</h1>
      <Suspense>
        <Safety />
      </Suspense>
    </>
  );
}

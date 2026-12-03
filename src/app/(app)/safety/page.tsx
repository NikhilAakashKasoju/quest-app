import { Suspense } from "react";
import { requireUser } from "@/lib/session";

async function Content() {
  await requireUser();
  return <p className="text-muted">Nothing has been added yet.</p>;
}

/** Admin-written content arrives in Phase 4. */
export default function SafetyPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Safety &amp; Protocols</h1>
      <Suspense>
        <Content />
      </Suspense>
    </>
  );
}

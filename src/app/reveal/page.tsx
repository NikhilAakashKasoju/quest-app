import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import type { TeamSlug } from "@/lib/teams";
import { TeamReveal } from "./team-reveal";

export const metadata = { title: "Your team" };

async function Reveal() {
  const user = await requireUser();
  if (!user.team || user.teamRevealedAt) redirect("/home");
  return (
    <TeamReveal
      slug={user.team.slug as TeamSlug}
      name={user.team.name}
      motto={user.team.motto}
    />
  );
}

export default function RevealPage() {
  return (
    <main className="min-h-dvh">
      <Suspense>
        <Reveal />
      </Suspense>
    </main>
  );
}

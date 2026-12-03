import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Emblem } from "@/components/emblem";
import { EventCard } from "@/components/event-card";
import { HexagonLeaderboard } from "@/components/hexagon-leaderboard";
import { APP_NAME } from "@/lib/brand";
import { attendanceRecord, getParticipantEvents } from "@/lib/participant-events";
import { formatScore, getTeamScores } from "@/lib/scores";
import { requireUser } from "@/lib/session";
import type { TeamSlug } from "@/lib/teams";

async function Home() {
  const user = await requireUser();
  if (user.team && !user.teamRevealedAt) redirect("/reveal");
  const [scores, list] = await Promise.all([
    getTeamScores(),
    getParticipantEvents(user.id),
  ]);
  const slug = user.team?.slug as TeamSlug | undefined;
  const score = scores.find((s) => s.slug === slug)?.score ?? null;
  const next = list.find((e) => e.status === "open" || e.status === "upcoming");
  const record = attendanceRecord(list);
  return (
    <>
      <AutoRefresh seconds={30} />
      {slug ? (
        <header
          className="flex w-full flex-col items-center rounded-card p-2"
          style={{
            background: `var(--team-${slug})`,
            color: `var(--team-${slug}-on)`,
          }}
        >
          <Emblem team={slug} className="size-8" />
          <h1 className="font-display text-3xl">{user.team?.name}</h1>
          <p className="tabular">
            {score === null ? "No score yet" : `${formatScore(score)} out of 100`}
          </p>
        </header>
      ) : (
        <header>
          <h1 className="font-display text-3xl">{APP_NAME}</h1>
          <p>You&apos;re not in a team yet.</p>
        </header>
      )}
      <HexagonLeaderboard scores={scores} mine={slug} />
      {slug && (
        <Link href="/checkin" className={buttonClass}>
          Enter code / Scan QR
        </Link>
      )}
      {slug && (
        <p className="tabular text-sm">
          You&apos;ve attended {record.attended} of {record.assigned} events
        </p>
      )}
      {next && (
        <section className="flex w-full flex-col gap-1">
          <h2 className="font-display text-xl">Next event</h2>
          <EventCard event={next} />
        </section>
      )}
      {user.role !== "participant" && (
        <Link href="/admin/events" className={linkClass}>
          Admin
        </Link>
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

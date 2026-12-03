import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { buttonClass, linkClass } from "@/components/button-styles";
import { EventCard } from "@/components/event-card";
import { InstallPrompt } from "@/components/install-prompt";
import { HexagonLeaderboard } from "@/components/hexagon-leaderboard";
import { getUserAlerts } from "@/lib/alerts";
import { Replay } from "@/components/replay";
import { TeamBanner } from "@/components/team-banner";
import { APP_NAME } from "@/lib/brand";
import { attendanceRecord, getParticipantEvents } from "@/lib/participant-events";
import { getTeamScores } from "@/lib/scores";
import { requireUser } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { teamStyle } from "@/lib/team-style";
import type { TeamSlug } from "@/lib/teams";

export const metadata = { title: "Home" };

async function Home() {
  const user = await requireUser();
  if (user.team && !user.teamRevealedAt) redirect("/reveal");
  const [scores, list, [latest]] = await Promise.all([
    getTeamScores(),
    getParticipantEvents(user.id),
    getUserAlerts(user.id),
  ]);
  const slug = user.team?.slug as TeamSlug | undefined;
  const score = scores.find((s) => s.slug === slug)?.score ?? null;
  const next = list.find((e) => e.status === "open" || e.status === "upcoming");
  const record = attendanceRecord(list);
  return (
    <>
      <AutoRefresh seconds={30} />
      {slug ? (
        <TeamBanner
          slug={slug}
          name={user.team?.name ?? ""}
          score={score}
          className="-mx-2 w-[calc(100%+2rem)]"
        />
      ) : (
        <header>
          <h1 className="font-display text-3xl">{APP_NAME}</h1>
          <p>You&apos;re not in a team yet.</p>
        </header>
      )}
      <Replay>
        <HexagonLeaderboard scores={scores} mine={slug} moving />
      </Replay>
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
          <div style={teamStyle(slug)}>
            <EventCard event={next} />
          </div>
        </section>
      )}
      {latest && (
        <section className="w-full">
          <h2 className="font-display text-xl">Latest alert</h2>
          <p className="font-semibold">{latest.title}</p>
          <p className="text-sm break-words">{latest.body}</p>
          <p className="text-sm text-muted">
            {formatDateTime(new Date(latest.sentAt))}
          </p>
        </section>
      )}
      <InstallPrompt />
      {user.role !== "participant" && (
        <Link href="/admin" className={linkClass}>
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

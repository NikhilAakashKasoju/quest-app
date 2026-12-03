import Link from "next/link";
import { Suspense } from "react";
import { joinTeam, leaveTeam } from "@/app/actions/people";
import { linkClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { Emblem } from "@/components/emblem";
import { getTrends } from "@/lib/overview";
import { formatScore, getTeamScores } from "@/lib/scores";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";

export const metadata = { title: "Teams" };

async function Teams() {
  const admin = await requireAdmin();
  const [scores, trends] = await Promise.all([getTeamScores(), getTrends()]);
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {TEAMS.map((team) => {
        const score = scores.find((s) => s.slug === team.slug);
        const trend = trends.get(team.slug) ?? [];
        return (
          <li
            key={team.slug}
            className="flex flex-col items-center gap-0.5 rounded-card border border-muted p-2 text-center"
          >
            <Emblem team={team.slug} className="size-8" />
            <h2
              className="font-display text-xl"
              style={{ color: `var(--team-${team.slug}-text)` }}
            >
              {team.name}
            </h2>
            <p className="tabular font-display text-3xl">
              {formatScore(score?.score ?? null)}
            </p>
            <p className="tabular text-sm">
              {score?.members ?? 0} members, {score?.checkins ?? 0} check-ins
            </p>
            <p className="tabular text-sm">
              {trend.length
                ? `Recent attendance: ${trend.map((p) => `${Math.round(p)}%`).join(" → ")}`
                : "No closed events yet"}
            </p>
            <Link href={`/admin/people?team=${team.slug}`} className={linkClass}>
              Members
            </Link>
            <Link href={`/admin/teams/${team.slug}`} className={linkClass}>
              View as this team
            </Link>
            {admin.team?.slug === team.slug ? (
              <>
                <p className="flex min-h-6 items-center font-semibold">
                  Your team
                </p>
                <form action={leaveTeam.bind(null, team.slug)}>
                  <ConfirmButton
                    className={linkClass}
                    question={`Leave ${team.name}? You can join a team again at any time.`}
                  >
                    Leave this team
                  </ConfirmButton>
                </form>
              </>
            ) : (
              <form action={joinTeam.bind(null, team.slug)}>
                <ConfirmButton
                  className={linkClass}
                  question={
                    admin.team
                      ? `Leave ${admin.team.name} and join ${team.name}?`
                      : `Join ${team.name} as a participant?`
                  }
                >
                  Join this team
                </ConfirmButton>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function TeamsPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Teams</h1>
      <Suspense>
        <Teams />
      </Suspense>
    </>
  );
}

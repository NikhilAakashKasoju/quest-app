import Link from "next/link";
import { Suspense } from "react";
import { joinTeam, leaveTeam } from "@/app/actions/people";
import { PageHeader } from "@/components/admin/ui";
import { secondaryClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { EmblemLines } from "@/components/emblem";
import { getTrends } from "@/lib/overview";
import { formatScore, getTeamScores } from "@/lib/scores";
import { requireAdmin } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";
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
        const mine = admin.team?.slug === team.slug;
        return (
          <li
            key={team.slug}
            style={teamStyle(team.slug)}
            className="flex flex-col overflow-hidden rounded-card border border-line bg-surface"
          >
            <div className="flex items-center gap-1 bg-[var(--c)] p-2 text-[var(--c-on)]">
              <EmblemLines team={team.slug} className="size-5 shrink-0" />
              <h2 className="flex-1 font-display text-2xl">{team.name}</h2>
              {mine && (
                <span className="rounded-full border border-current px-1 py-0.5 text-xs font-medium">
                  Your team
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-2">
              <dl className="tabular grid grid-cols-3 gap-1">
                {[
                  ["Score", formatScore(score?.score ?? null)],
                  ["Members", score?.members ?? 0],
                  ["Check-ins", score?.checkins ?? 0],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-display text-3xl">{value}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <p className="text-sm text-muted">Attendance, latest events</p>
                {trend.length ? (
                  <ol className="tabular mt-1 flex h-10 items-end gap-1">
                    {trend.map((percent, i) => (
                      <li
                        key={i}
                        className="flex h-full max-w-8 flex-1 flex-col items-center justify-end text-xs"
                      >
                        {Math.round(percent)}%
                        <span
                          aria-hidden="true"
                          className="mt-0.5 w-full rounded-t-control bg-[var(--c)]"
                          style={{ height: `${Math.max(3, percent * 0.7)}%` }}
                        />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-1 grid h-10 place-items-center rounded-control bg-ink/3 text-sm text-muted">
                    No closed events yet
                  </p>
                )}
              </div>
              <div className="mt-auto flex flex-wrap gap-1">
                <Link
                  href={`/admin/people?team=${team.slug}`}
                  className={secondaryClass}
                >
                  Members
                </Link>
                <Link
                  href={`/admin/teams/${team.slug}`}
                  className={secondaryClass}
                >
                  View as this team
                </Link>
                {mine ? (
                  <form action={leaveTeam.bind(null, team.slug)}>
                    <ConfirmButton
                      className={secondaryClass}
                      question={`Leave ${team.name}? You can join a team again at any time.`}
                    >
                      Leave this team
                    </ConfirmButton>
                  </form>
                ) : (
                  <form action={joinTeam.bind(null, team.slug)}>
                    <ConfirmButton
                      className={secondaryClass}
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
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function TeamsPage() {
  return (
    <>
      <PageHeader
        title="Teams"
        description="Six teams, how they are doing, and what their members see."
      />
      <Suspense>
        <Teams />
      </Suspense>
    </>
  );
}

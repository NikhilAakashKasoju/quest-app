import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { linkClass } from "@/components/button-styles";
import { HexagonLeaderboard } from "@/components/hexagon-leaderboard";
import { TeamChip } from "@/components/team-chip";
import { getActivity, getOverview } from "@/lib/overview";
import { formatScore, getTeamScores } from "@/lib/scores";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Overview" };

async function Overview() {
  await requireAdmin();
  const [totals, scores, activity] = await Promise.all([
    getOverview(),
    getTeamScores(),
    getActivity(),
  ]);
  const tiles = [
    ["Registered", totals.users],
    ["Active in 15 min", totals.active],
    ["Events today", totals.events_today],
    ["Check-ins today", totals.checkins_today],
  ] as const;
  return (
    <>
      <AutoRefresh seconds={15} />
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-card border border-muted p-2">
            <dt className="text-sm">{label}</dt>
            <dd className="tabular font-display text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      {totals.deletion_requests > 0 && (
        <Link
          href="/admin/people?status=deletion"
          className={`${linkClass} self-start`}
        >
          Account deletion requests: {totals.deletion_requests}
        </Link>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="flex flex-col items-center gap-2">
          <h2 className="font-display text-xl">Standings</h2>
          <div className="w-full max-w-md text-center">
            <HexagonLeaderboard scores={scores} />
          </div>
          <div className="w-full overflow-x-auto">
            <table className="tabular w-full text-left text-sm">
              <thead>
                <tr className="border-b border-muted">
                  {["Team", "Score", "Members", "Check-ins"].map((h) => (
                    <th key={h} scope="col" className="p-1 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scores.map((s) => (
                  <tr key={s.slug} className="border-b border-muted">
                    <td className="p-1">
                      <TeamChip slug={s.slug} name={s.name} />
                    </td>
                    <td className="p-1">{formatScore(s.score)}</td>
                    <td className="p-1">{s.members}</td>
                    <td className="p-1">{s.checkins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="flex flex-col gap-1">
          <h2 className="font-display text-xl">Recent activity</h2>
          <ul className="text-sm">
            {activity.map((item) => (
              <li key={item.id} className="border-b border-muted py-1">
                <span className="break-words">{item.text}</span>
                <span className="block text-muted">
                  {formatDateTime(item.at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

export default function OverviewPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Overview</h1>
      <Suspense>
        <Overview />
      </Suspense>
    </>
  );
}

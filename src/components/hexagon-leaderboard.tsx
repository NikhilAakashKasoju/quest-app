import type { CSSProperties } from "react";
import { formatScore, type TeamScore } from "@/lib/scores";
import { TEAMS } from "@/lib/teams";
import { Emblem } from "./emblem";
import { ResonanceHexagon } from "./resonance-hexagon";

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th"];

/** Each facet fills from the centre outward: one ring is 10 points. */
export function HexagonLeaderboard({
  scores,
  mine,
  moving = false,
}: {
  scores: TeamScore[];
  mine?: string;
  /** Keeps the team logos in motion */
  moving?: boolean;
}) {
  const bySlug = new Map(scores.map((s, i) => [s.slug, { ...s, rank: i }]));
  const label = (index: number) => {
    const team = TEAMS[index];
    const entry = bySlug.get(team.slug);
    const score = entry?.score ?? null;
    return (
      <li
        key={team.slug}
        className={`arrive flex flex-col items-center ${team.slug === mine ? "font-semibold" : ""}`}
        style={
          {
            color: `var(--team-${team.slug}-text)`,
            // Just after the light starts along this team's facet.
            animationDelay: `${index * 80 + 200}ms`,
            "--from": index < 3 ? "-24px" : "24px",
            "--wave": `${index * -800}ms`,
          } as CSSProperties
        }
      >
        <Emblem team={team.slug} className="float size-4" />
        <span className="tabular font-display text-xl">
          {formatScore(score)}
        </span>
        <span className="text-xs">{team.name}</span>
        <span className="text-xs">
          {score === null ? "No score yet" : ORDINALS[entry?.rank ?? 0]}
          {team.slug === mine && <span className="sr-only"> (your team)</span>}
        </span>
      </li>
    );
  };
  return (
    <section
      aria-label="Leaderboard"
      className={`home-motion flex w-full flex-col gap-2 ${moving ? "moving" : ""}`}
    >
      <div className="-mx-1 grid grid-cols-[1fr_2fr_1fr] items-center gap-x-1">
        <ul className="relative grid gap-2">{[5, 4, 3].map(label)}</ul>
        <ResonanceHexagon
          scores={TEAMS.map((t) => bySlug.get(t.slug)?.score ?? 0)}
          mine={mine}
          className="w-full"
        />
        <ul className="relative grid gap-2">{[0, 1, 2].map(label)}</ul>
      </div>
      <p className="text-sm text-muted">Each ring is 10 points</p>
    </section>
  );
}

import { hexagonFacets } from "@/lib/hexagon";
import { formatScore, type TeamScore } from "@/lib/scores";
import { TEAMS } from "@/lib/teams";
import { Emblem } from "./emblem";

const INNER = 13;
const OUTER = 43;
const BACKGROUND = hexagonFacets(OUTER, INNER);
const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th"];

/** Facets fill from the centre outward in proportion to each score. */
export function HexagonLeaderboard({
  scores,
  mine,
}: {
  scores: TeamScore[];
  mine?: string;
}) {
  const bySlug = new Map(scores.map((s, i) => [s.slug, { ...s, rank: i }]));
  const label = (index: number) => {
    const team = TEAMS[index];
    const entry = bySlug.get(team.slug);
    const score = entry?.score ?? null;
    return (
      <li
        key={team.slug}
        className={`flex flex-col items-center justify-center ${team.slug === mine ? "font-semibold" : ""}`}
        style={{ color: `var(--team-${team.slug}-text)` }}
      >
        <Emblem team={team.slug} className="size-4" />
        <span className="text-xs">{team.name}</span>
        <span className="tabular font-display text-xl">
          {formatScore(score)}
        </span>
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
      className="grid w-full grid-cols-[1fr_1.3fr_1fr] items-center"
    >
      <ul className="grid gap-2">{[5, 4, 3].map(label)}</ul>
      <svg viewBox="-50 -50 100 100" aria-hidden="true" className="w-full overflow-visible">
        {TEAMS.map((team, i) => {
          const score = bySlug.get(team.slug)?.score ?? 0;
          const reach = INNER + ((OUTER - INNER) * Math.min(100, score)) / 100;
          const color = `var(--team-${team.slug})`;
          return (
            <g
              key={team.slug}
              style={
                team.slug === mine
                  ? { filter: `drop-shadow(0 0 3px ${color})` }
                  : undefined
              }
            >
              <polygon
                points={BACKGROUND[i]}
                fill={`var(--team-${team.slug}-tint)`}
                stroke={color}
                strokeWidth={team.slug === mine ? 1.2 : 0.4}
              />
              {score > 0 && (
                <polygon points={hexagonFacets(reach, INNER)[i]} fill={color} />
              )}
            </g>
          );
        })}
      </svg>
      <ul className="grid gap-2">{[0, 1, 2].map(label)}</ul>
    </section>
  );
}

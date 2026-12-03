import { scoreBands } from "@/lib/hexagon";
import { TEAMS } from "@/lib/teams";

/** Ten rings per facet, lit outward from the centre. Decorative. */
export function ResonanceHexagon({
  scores,
  mine,
  className,
}: {
  /** 0 to 100, in team order */
  scores: number[];
  mine?: string;
  className?: string;
}) {
  const facets = scoreBands(scores);
  return (
    <svg
      viewBox="-40 -46 80 92"
      aria-hidden="true"
      className={`overflow-visible ${className ?? ""}`}
    >
      {TEAMS.map((team, i) => (
        <g
          key={team.slug}
          style={
            team.slug === mine
              ? { filter: `drop-shadow(0 0 2px var(--team-${team.slug}))` }
              : undefined
          }
        >
          {facets[i].map((band, k) => (
            <g key={k}>
              <polygon
                points={band.base}
                fill={`var(--team-${team.slug}-tint)`}
              />
              {band.lit && (
                <polygon
                  points={band.lit}
                  fill={`var(--team-${team.slug})`}
                  className="light"
                  style={{ animationDelay: band.delay }}
                />
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

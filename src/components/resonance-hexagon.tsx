import { hexagonFacets, scoreBands } from "@/lib/hexagon";
import { TEAMS } from "@/lib/teams";

const GLOW = [7, 5.5, 4, 2.5, 1.2];
const FACETS = hexagonFacets(42.2, 13, 2.2);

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
        <g key={team.slug}>
          {/* Layered strokes: Safari ignores CSS filters inside an SVG. */}
          {team.slug === mine &&
            GLOW.map((width) => (
              <polygon
                key={width}
                points={FACETS[i]}
                fill="none"
                stroke={`var(--team-${team.slug})`}
                strokeWidth={width}
                strokeLinejoin="round"
                opacity="0.09"
              />
            ))}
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

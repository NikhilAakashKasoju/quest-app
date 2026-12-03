import { hexagonFacets, scoreBands } from "@/lib/hexagon";
import { TEAMS } from "@/lib/teams";

// Outline widths, widest first: together they fade outward like light.
const GLOW = [13, 11, 9, 7, 5, 3.2, 1.6];
// From the centre, so the larger facet moves outward, clear of its neighbours.
const MINE = "scale(1.1)";
// Round the hexagon, and outward along each facet.
const delay = (facet: number, ring: number) => `${facet * 80 + ring * 45}ms`;
const FACETS = hexagonFacets(42.2, 13, 2.2);

/**
 * Ten rings per facet, lit outward from the centre. Light passes through every
 * ring, so an empty hexagon comes alive too. Decorative.
 */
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
  // The user's own facet last, so its glow falls on the others.
  const drawn = TEAMS.map((team, i) => ({ team, i })).sort(
    (a, b) => Number(a.team.slug === mine) - Number(b.team.slug === mine),
  );
  return (
    <svg
      viewBox="-43 -50 86 100"
      aria-hidden="true"
      className={`overflow-visible ${className ?? ""}`}
    >
      {drawn.map(({ team, i }) => (
        <g
          key={team.slug}
          transform={team.slug === mine ? MINE : undefined}
        >
          {/* Layered strokes: Safari ignores CSS filters inside an SVG. */}
          {team.slug === mine &&
            GLOW.map((width) => (
              <polygon
                key={width}
                className="light"
                style={{ animationDelay: "900ms" }}
                points={FACETS[i]}
                fill="none"
                stroke={`var(--team-${team.slug})`}
                strokeWidth={width}
                strokeLinejoin="round"
                opacity="0.1"
              />
            ))}
          {/* Keeps the glow out from between the rings. */}
          {team.slug === mine && (
            <polygon points={FACETS[i]} fill="var(--base)" />
          )}
          {facets[i].map((band, k) => (
            <g key={k}>
              <polygon
                points={band.base}
                fill={`var(--team-${team.slug}-tint)`}
              />
              {band.lit ? (
                <polygon
                  points={band.lit}
                  fill={`var(--team-${team.slug})`}
                  className="light"
                  style={{ animationDelay: delay(i, k) }}
                />
              ) : (
                <polygon
                  points={band.base}
                  fill={`var(--team-${team.slug})`}
                  className="sweep"
                  style={{ animationDelay: delay(i, k) }}
                />
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

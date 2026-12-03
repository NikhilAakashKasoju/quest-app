import { hexagonFacets } from "@/lib/hexagon";
import { TEAMS } from "@/lib/teams";

const FACETS = hexagonFacets();

/** The Quest App logo mark. Decorative: pair it with the wordmark. */
export function HexagonMark({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={className}>
      {TEAMS.map((team, i) => (
        <polygon
          key={team.slug}
          points={FACETS[i]}
          fill={`var(--team-${team.slug})`}
        />
      ))}
    </svg>
  );
}

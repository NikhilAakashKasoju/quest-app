import type { TeamSlug } from "@/lib/teams";

/** Original line icons on a 24-unit grid, one stroke weight. */
const PATHS: Record<TeamSlug, string[]> = {
  bold: [
    "M12 2.5 15.5 4 19 5l1 4 1.5 3-1.5 3.5-1 3.5-3.5 1.5L12 21.5 8.5 20.5 5 19l-1-3.5L2.5 12 4 9l1-4 3.5-1Z",
    "M8 9.5c2.5-1.5 5.5-1.5 8 0v4.5c0 2-2 3.5-4 3.5s-4-1.5-4-3.5Z",
    "M10 11.5v.5M14 11.5v.5M11 14h2l-1 1.2Z",
  ],
  brave: [
    "M12 2.5 20 5.5v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6Z",
    "M12 6.5v11M7.5 10.5h9",
  ],
  fearless: [
    "M4 19.5h16M5 16.5 3.5 8 8 11.5C8.5 8 10.5 6.5 12 2.5c1.5 4 3.5 5.5 4 9L20.5 8 19 16.5Z",
    "M12 10c-1.5 2-1.5 3.5 0 4 1.5-.5 1.5-2 0-4Z",
  ],
  unbound: [
    "M12 19V8",
    "M12 11C10 7 6.5 5 2 5c0 4 1.5 6.5 4 7.5-.5 2.5 2 5 6 4.5",
    "M12 11c2-4 5.5-6 10-6 0 4-1.5 6.5-4 7.5.5 2.5-2 5-6 4.5",
  ],
  trailblazers: [
    "M16 4.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z",
    "M12.5 6 3 12.5M12.3 10 4 18M14.5 12.2 9 20.5",
  ],
  pathfinders: [
    "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Z",
    "m15.5 8.5-2 5-5 2 2-5ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2",
  ],
};

/** A team emblem inside its hexagon badge. Decorative: show the name too. */
export function Emblem({
  team,
  className,
}: {
  team: TeamSlug;
  className?: string;
}) {
  return (
    <svg
      viewBox="-12 -12 48 48"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke={`var(--team-${team}-on)`}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon
        points="12,-11 31.9,0.5 31.9,23.5 12,35 -7.9,23.5 -7.9,0.5"
        fill={`var(--team-${team})`}
        stroke="none"
      />
      {PATHS[team].map((d, i) => (
        <path key={d} d={d} className={`emblem-${team}-${i}`} />
      ))}
    </svg>
  );
}

/** Just the emblem's lines, in the current color. Decorative. */
export function EmblemLines({
  team,
  className,
}: {
  team: TeamSlug;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[team].map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          className={`emblem-${team}-${i}`}
        />
      ))}
    </svg>
  );
}

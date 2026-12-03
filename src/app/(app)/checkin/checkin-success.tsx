"use client";

import { useEffect, useState } from "react";
import { hexagonFacets } from "@/lib/hexagon";
import { TEAMS, type TeamSlug } from "@/lib/teams";
import styles from "./checkin-success.module.css";

const FACETS = hexagonFacets();

export function CheckinSuccess({
  slug,
  title,
  teamName,
  checkins,
  size,
}: {
  slug: TeamSlug;
  title: string;
  teamName: string;
  checkins: number;
  size: number;
}) {
  const [count, setCount] = useState(Math.max(0, checkins - 1));
  useEffect(() => {
    const timer = setTimeout(() => setCount(checkins), 1200);
    return () => clearTimeout(timer);
  }, [checkins]);
  return (
    <section className="flex flex-col items-center gap-1" role="status">
      <svg viewBox="-54 -54 108 108" aria-hidden="true" className="size-20">
        {TEAMS.map((team, i) => (
          <polygon
            key={team.slug}
            points={FACETS[i]}
            fill={`var(--team-${team.slug}${team.slug === slug ? "" : "-tint"})`}
            className={team.slug === slug ? styles.pulse : undefined}
          />
        ))}
        <polygon
          points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26"
          pathLength={100}
          fill="none"
          stroke={`var(--team-${slug})`}
          strokeWidth="1.5"
          className={styles.ring}
        />
      </svg>
      <h2
        className="font-display text-2xl"
        style={{ color: `var(--team-${slug}-text)` }}
      >
        You&apos;re checked in
      </h2>
      <p>{title}</p>
      <p className="tabular text-sm">
        {count} of {size} from {teamName} are here
      </p>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Emblem } from "@/components/emblem";
import { hexagon } from "@/lib/hexagon";
import type { TeamSlug } from "@/lib/teams";
import styles from "./checkin-success.module.css";

const WAVES = [76, 90, 104, 118, 132];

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
      <div className="relative grid size-32 place-items-center">
        <svg
          viewBox="-150 -150 300 300"
          aria-hidden="true"
          className="absolute inset-0"
          fill="none"
          stroke="var(--c)"
          strokeWidth="1.5"
        >
          {WAVES.map((r, i) => (
            <g key={r} opacity={0.8 - i * 0.14}>
              <polygon
                points={hexagon(r)}
                className={styles.wave}
                style={{ animationDelay: `${i * 100}ms` }}
              />
            </g>
          ))}
          <polygon
            points={hexagon(146)}
            pathLength={1}
            strokeWidth="3"
            className={styles.ring}
          />
        </svg>
        <Emblem team={slug} className="size-14" />
      </div>
      <h2 className="font-display text-4xl text-[var(--c-text)]">
        You&apos;re checked in
      </h2>
      <p>{title}</p>
      <p className="tabular">
        {count} of {size} from {teamName} are here
      </p>
    </section>
  );
}

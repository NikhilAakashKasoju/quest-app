"use client";

import { useState } from "react";
import { finishReveal } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Emblem } from "@/components/emblem";
import { hexagonFacets } from "@/lib/hexagon";
import { TEAMS, type TeamSlug } from "@/lib/teams";
import styles from "./team-reveal.module.css";

const FACETS = hexagonFacets();

export function TeamReveal({
  slug,
  name,
  motto,
}: {
  slug: TeamSlug;
  name: string;
  motto: string;
}) {
  const [finished, setFinished] = useState(false);
  return (
    <div className={styles.stage} data-finished={finished || undefined}>
      <svg
        viewBox="-50 -50 100 100"
        aria-hidden="true"
        className={styles.hexagon}
      >
        {TEAMS.map((team, i) => (
          <polygon
            key={team.slug}
            points={FACETS[i]}
            fill={`var(--team-${team.slug})`}
            className={team.slug === slug ? styles.mine : styles.facet}
            style={{ animationDelay: `${i * 300}ms, 2200ms` }}
          />
        ))}
      </svg>
      <div
        aria-hidden="true"
        className={styles.fill}
        style={{ background: `var(--team-${slug}-tint)` }}
      />
      <div
        className={styles.result}
        onAnimationEnd={() => setFinished(true)}
      >
        <p>You are in</p>
        <Emblem team={slug} className="size-20" />
        <h1
          className="font-display text-4xl"
          style={{ color: `var(--team-${slug}-text)` }}
        >
          {name}
        </h1>
        <p>{motto}</p>
        <form action={finishReveal} className="w-full max-w-xs">
          <button type="submit" className={buttonClass}>
            Continue
          </button>
        </form>
      </div>
      {!finished && (
        <div className={styles.skip}>
          <button
            type="button"
            onClick={() => setFinished(true)}
            className={`${linkClass} px-2`}
          >
            Skip
          </button>
        </div>
      )}
    </div>
  );
}

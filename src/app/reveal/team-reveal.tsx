"use client";

import { useState } from "react";
import { finishReveal } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import { EmblemLines } from "@/components/emblem";
import { Ripples } from "@/components/ripples";
import { scoreBands } from "@/lib/hexagon";
import { teamStyle } from "@/lib/team-style";
import { TEAMS, type TeamSlug } from "@/lib/teams";
import styles from "./team-reveal.module.css";

const FACETS = scoreBands(TEAMS.map(() => 100));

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
    <div
      className={styles.stage}
      style={teamStyle(slug)}
      data-finished={finished || undefined}
    >
      <div aria-hidden="true" className={styles.hexagon}>
        <svg viewBox="-50 -50 100 100" className={styles.turn}>
          {TEAMS.map((team, i) => (
            <g
              key={team.slug}
              fill={`var(--team-${team.slug})`}
              className={styles.facet}
              style={{ animationDelay: `${i * 200}ms` }}
            >
              {FACETS[i].map((band, k) => (
                <polygon key={k} points={band.base} />
              ))}
            </g>
          ))}
        </svg>
      </div>
      <div aria-hidden="true" className={styles.wash}>
        <Ripples
          from={110}
          step={32}
          count={10}
          viewBox="-195 -422 390 844"
          className={styles.ripples}
        />
      </div>
      <div className={styles.result}>
        <EmblemLines team={slug} className={styles.emblem} />
        <div
          className={styles.words}
          onAnimationEnd={() => setFinished(true)}
        >
          <p>You are in</p>
          <h1 className="font-display text-5xl text-[var(--c-text)]">{name}</h1>
          <p>{motto}</p>
          <form action={finishReveal} className="mt-2 w-full max-w-sm">
            <button type="submit" className={buttonClass}>
              Continue
            </button>
          </form>
        </div>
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

import type { CSSProperties } from "react";
import { TEAMS } from "./teams";

/** Themes everything inside an element in a team's color. */
export function teamStyle(slug: string | undefined): CSSProperties | undefined {
  if (!TEAMS.some((team) => team.slug === slug)) return undefined;
  return {
    "--c": `var(--team-${slug})`,
    "--c-tint": `var(--team-${slug}-tint)`,
    "--c-text": `var(--team-${slug}-text)`,
    "--c-on": `var(--team-${slug}-on)`,
  } as CSSProperties;
}

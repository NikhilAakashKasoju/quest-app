import { formatScore } from "@/lib/scores";
import type { TeamSlug } from "@/lib/teams";
import { Emblem } from "./emblem";

export function TeamBanner({
  slug,
  name,
  score,
}: {
  slug: TeamSlug;
  name: string;
  score: number | null;
}) {
  return (
    <header
      className="flex w-full flex-col items-center rounded-card p-2"
      style={{
        background: `var(--team-${slug})`,
        color: `var(--team-${slug}-on)`,
      }}
    >
      <Emblem team={slug} className="size-8" />
      <h1 className="font-display text-3xl">{name}</h1>
      <p className="tabular">
        {score === null ? "No score yet" : `${formatScore(score)} out of 100`}
      </p>
    </header>
  );
}

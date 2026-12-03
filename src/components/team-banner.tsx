import { formatScore } from "@/lib/scores";
import { teamStyle } from "@/lib/team-style";
import type { TeamSlug } from "@/lib/teams";
import { EmblemLines } from "./emblem";
import { Ripples } from "./ripples";

/** The team's band, pointing down to the hexagon below it. */
export function TeamBanner({
  slug,
  name,
  score,
  className = "w-full",
}: {
  slug: TeamSlug;
  name: string;
  score: number | null;
  className?: string;
}) {
  return (
    <header
      className={`relative overflow-hidden bg-[var(--c)] px-2 pt-3 pb-8 text-[var(--c-on)] [clip-path:polygon(0_0,100%_0,100%_82%,50%_100%,0_82%)] ${className}`}
      style={teamStyle(slug)}
    >
      <Ripples
        from={60}
        step={32}
        count={8}
        viewBox="-195 -110 390 260"
        className="absolute inset-0 size-full"
      />
      <div className="relative flex flex-col items-center">
        <span className="moving">
          <EmblemLines team={slug} className="float size-7" />
        </span>
        <h1 className="font-display text-3xl">{name}</h1>
        <p className="tabular font-display text-5xl">{formatScore(score)}</p>
        <p className="text-sm">
          {score === null ? "No score yet" : "out of 100"}
        </p>
      </div>
    </header>
  );
}

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/ui";
import { linkClass } from "@/components/button-styles";
import { HexagonLeaderboard } from "@/components/hexagon-leaderboard";
import { EventCard } from "@/components/event-card";
import { TeamBanner } from "@/components/team-banner";
import { db } from "@/db";
import { alerts, events, eventTeams, teams } from "@/db/schema";
import { getTeamScores } from "@/lib/scores";
import { requireAdmin } from "@/lib/session";
import { TEAMS } from "@/lib/teams";

export const metadata = { title: "Team view" };

type Props = PageProps<"/admin/teams/[slug]">;

async function TeamView({ params }: Pick<Props, "params">) {
  await requireAdmin();
  const { slug } = await params;
  const team = TEAMS.find((t) => t.slug === slug);
  if (!team) notFound();
  const [scores, list, [latest]] = await Promise.all([
    getTeamScores(),
    db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        venue: events.venue,
        facilitator: events.facilitator,
        coverUrl: events.coverUrl,
        startsAt: events.startsAt,
        endsAt: events.endsAt,
        opensAt: events.checkinOpensAt,
        closesAt: events.checkinClosesAt,
      })
      .from(events)
      .innerJoin(eventTeams, eq(eventTeams.eventId, events.id))
      .innerJoin(teams, eq(teams.id, eventTeams.teamId))
      .where(and(eq(teams.slug, slug), isNull(events.deletedAt)))
      .orderBy(asc(events.startsAt)),
    db
      .select({ title: alerts.title, body: alerts.body })
      .from(alerts)
      .where(
        sql`${alerts.audienceTeamIds} is null or (select id from teams where slug = ${slug}) = any(${alerts.audienceTeamIds})`,
      )
      .orderBy(sql`${alerts.sentAt} desc`)
      .limit(1),
  ]);
  const now = new Date();
  const score = scores.find((s) => s.slug === slug)?.score ?? null;
  return (
    <>
      <PageHeader
        title="Team view"
        description={`What members of ${team.name} see. Personal attendance isn't shown.`}
        back={{ href: "/admin/teams", label: "Teams" }}
      />
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 overflow-hidden rounded-card border border-line bg-surface px-2 pb-3 text-center">
      <TeamBanner slug={team.slug} name={team.name} score={score} className="-mx-2 w-[calc(100%+2rem)]" />
      <HexagonLeaderboard scores={scores} mine={slug} moving />
      {latest && (
        <section className="w-full">
          <h2 className="font-display text-xl">Latest alert</h2>
          <p className="font-semibold">{latest.title}</p>
          <p className="text-sm break-words">{latest.body}</p>
        </section>
      )}
      <section className="flex w-full flex-col gap-2">
        <h2 className="font-display text-xl">Events</h2>
        {list.length === 0 && <p className="text-muted">No events yet.</p>}
        {list.map((event) => (
          <EventCard
            key={event.id}
            preview
            event={{
              ...event,
              ratedAt: null,
              canRate: false,
              status:
                now < event.opensAt
                  ? "upcoming"
                  : now < event.closesAt
                    ? "open"
                    : "closed",
            }}
          />
        ))}
      </section>
      <div className="flex gap-3">
        <Link href="/safety" className={linkClass}>
          Safety
        </Link>
        <Link href="/connect" className={linkClass}>
          Connect
        </Link>
      </div>
      </div>
    </>
  );
}

export default function TeamViewPage({ params }: Props) {
  return (
    <Suspense>
      <TeamView params={params} />
    </Suspense>
  );
}

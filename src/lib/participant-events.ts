import { and, asc, eq, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import {
  checkins,
  events,
  eventTeams,
  ratings,
  teamMemberships,
} from "@/db/schema";

const DAY = 24 * 60 * 60 * 1000;

export type EventStatus = 
  | "upcoming"
  | "open"
  | "attended"
  | "missed"
  | "closed";

/** Events for the user's team, plus any they attended before moving team. */
export async function getParticipantEvents(userId: string) {
  const rows = await db
    .selectDistinctOn([events.startsAt, events.id], {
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
      checkedInAt: checkins.createdAt,
      ratedAt: ratings.createdAt,
      teamId: teamMemberships.teamId,
    })
    .from(events)
    .innerJoin(eventTeams, eq(eventTeams.eventId, events.id))
    .leftJoin(
      teamMemberships,
      and(
        eq(teamMemberships.teamId, eventTeams.teamId),
        eq(teamMemberships.userId, userId),
      ),
    )
    .leftJoin(
      checkins,
      and(eq(checkins.eventId, events.id), eq(checkins.userId, userId)),
    )
    .leftJoin(
      ratings,
      and(eq(ratings.eventId, events.id), eq(ratings.userId, userId)),
    )
    .where(
      and(
        isNull(events.deletedAt),
        or(isNotNull(teamMemberships.teamId), isNotNull(checkins.id)),
      ),
    )
    .orderBy(asc(events.startsAt), asc(events.id), teamMemberships.teamId);

  const now = Date.now();
  return rows.map((row) => {
    const status: EventStatus = row.checkedInAt
      ? "attended"
      : now >= row.closesAt.getTime()
        ? "missed"
        : now >= row.opensAt.getTime()
          ? "open"
          : "upcoming";
    const canRate =
      row.checkedInAt !== null &&
      now - (row.ratedAt ?? row.checkedInAt).getTime() < DAY;
    return { ...row, status, canRate };
  });
}

export function attendanceRecord(
  list: Awaited<ReturnType<typeof getParticipantEvents>>,
) {
  return {
    attended: list.filter((e) => e.status === "attended").length,
    assigned: list.filter(
      (e) => e.status === "attended" || e.status === "missed",
    ).length,
  };
}

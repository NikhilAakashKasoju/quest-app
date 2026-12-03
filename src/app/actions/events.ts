"use server";

import { and, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { checkins, events, eventTeams, teamMemberships, teams, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { newEventCode } from "@/lib/event-code";
import { requireAdmin } from "@/lib/session";
import { MAX_COVER_BYTES, uploadCover } from "@/lib/storage";
import { parseIst } from "@/lib/time";
import { fieldErrors } from "@/lib/validation";
import type { FormState } from "./auth";

const MINUTE = 60_000;
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((v) => v || null);
const istDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a date and time.")
  .transform(parseIst)
  .refine((d) => !Number.isNaN(d.getTime()), "Choose a date and time.");

const eventSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title.").max(120),
    description: optionalText(2000),
    venue: z.string().trim().min(1, "Enter a venue.").max(200),
    facilitator: optionalText(120),
    startsAt: istDateTime,
    endsAt: istDateTime,
    windowMinutes: z.coerce
      .number()
      .int()
      .min(1, "Choose 1 to 30 minutes.")
      .max(30, "Choose 1 to 30 minutes."),
    weight: z.coerce
      .number()
      .min(0.1, "Choose a weight from 0.1 to 10.")
      .max(10, "Choose a weight from 0.1 to 10."),
    teams: z.array(z.string()).min(1, "Choose at least one team."),
  })
  .refine((v) => v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "The end must be after the start.",
  });

async function readEventForm(formData: FormData) {
  const parsed = eventSchema.safeParse({
    ...Object.fromEntries(formData),
    teams: formData.getAll("teams"),
  });
  const errors = parsed.success ? {} : fieldErrors(parsed.error);

  const cover = formData.get("cover");
  const hasCover = cover instanceof File && cover.size > 0;
  if (hasCover && cover.size > MAX_COVER_BYTES) {
    errors.cover = "Choose an image under 3 MB.";
  }
  if (!parsed.success || Object.keys(errors).length) {
    return { errors } as const;
  }

  let coverUrl: string | undefined;
  if (hasCover) {
    try {
      const uploaded = await uploadCover(cover);
      if (!uploaded) {
        return { errors: { cover: "Choose a PNG, JPEG or WebP image." } } as const;
      }
      coverUrl = uploaded;
    } catch {
      console.error("Cover upload failed");
      return { errors: { cover: "The image couldn't be uploaded." } } as const;
    }
  }
  const { teams: teamSlugs, windowMinutes, ...fields } = parsed.data;
  return { fields, teamSlugs, windowMinutes, coverUrl } as const;
}

const teamIdsFor = (slugs: string[]) =>
  db.select({ id: teams.id }).from(teams).where(inArray(teams.slug, slugs));

const windowFrom = (opens: Date, minutes: number) => ({
  checkinOpensAt: opens,
  checkinClosesAt: new Date(opens.getTime() + minutes * MINUTE),
});

function isCodeClash(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined;
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "23505"
  );
}

export async function createEvent(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const form = await readEventForm(formData);
  if ("errors" in form) return { errors: form.errors };
  const teamIds = await teamIdsFor(form.teamSlugs);
  if (!teamIds.length) return { errors: { teams: "Choose at least one team." } };

  let eventId: string | undefined;
  for (let tries = 0; tries < 5 && !eventId; tries++) {
    try {
      eventId = await db.transaction(async (tx) => {
        const [event] = await tx
          .insert(events)
          .values({
            ...form.fields,
            ...windowFrom(form.fields.endsAt, form.windowMinutes),
            coverUrl: form.coverUrl,
            code: newEventCode(),
            createdBy: admin.id,
          })
          .returning({ id: events.id });
        await tx
          .insert(eventTeams)
          .values(teamIds.map(({ id }) => ({ eventId: event.id, teamId: id })));
        await audit(tx, admin.id, "event.create", "event", event.id, {
          title: form.fields.title,
          teams: form.teamSlugs,
        });
        return event.id;
      });
    } catch (error) {
      if (isCodeClash(error)) continue;
      console.error("Event creation failed");
      break;
    }
  }
  if (!eventId) return { message: "Something went wrong. Please try again." };
  updateTag("scores");
  redirect(`/admin/events/${eventId}`);
}

export async function updateEvent(
  eventId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  if (!z.uuid().safeParse(eventId).success) return { message: "Event not found." };
  const form = await readEventForm(formData);
  if ("errors" in form) return { errors: form.errors };
  const teamIds = (await teamIdsFor(form.teamSlugs)).map(({ id }) => id);
  if (!teamIds.length) return { errors: { teams: "Choose at least one team." } };

  const message = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(events)
      .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
      .for("update");
    if (!current) return "Event not found.";

    const [stranded] = await tx
      .select({ id: checkins.id })
      .from(checkins)
      .where(
        and(eq(checkins.eventId, eventId), notInArray(checkins.teamId, teamIds)),
      )
      .limit(1);
    if (stranded) {
      return "A team with check-ins can't be removed. Remove its check-ins first.";
    }

    // A window opened by hand survives edits that don't touch the timing.
    const oldMinutes = Math.round(
      (current.checkinClosesAt.getTime() - current.checkinOpensAt.getTime()) /
        MINUTE,
    );
    const endChanged =
      current.endsAt.getTime() !== form.fields.endsAt.getTime();
    const window =
      endChanged || oldMinutes !== form.windowMinutes
        ? windowFrom(
            endChanged ? form.fields.endsAt : current.checkinOpensAt,
            form.windowMinutes,
          )
        : {};

    await tx
      .update(events)
      .set({
        ...form.fields,
        ...window,
        ...(form.coverUrl && { coverUrl: form.coverUrl }),
        ...(formData.get("removeCover") === "on" &&
          !form.coverUrl && { coverUrl: null }),
      })
      .where(eq(events.id, eventId));
    await tx
      .delete(eventTeams)
      .where(
        and(
          eq(eventTeams.eventId, eventId),
          notInArray(eventTeams.teamId, teamIds),
        ),
      );
    await tx
      .insert(eventTeams)
      .values(teamIds.map((teamId) => ({ eventId, teamId })))
      .onConflictDoNothing();
    await clearSnapshotsIfOpen(tx, eventId);
    await audit(tx, admin.id, "event.update", "event", eventId, {
      title: form.fields.title,
      teams: form.teamSlugs,
    });
    return null;
  });
  if (message) return { message };
  updateTag("scores");
  redirect(`/admin/events/${eventId}`);
}

/** A window that closes in the future must be measured again when it does. */
function clearSnapshotsIfOpen(
  tx: Pick<typeof db, "execute">,
  eventId: string,
) {
  return tx.execute(sql`
    update event_teams et set team_size_snapshot = null
    from events e
    where e.id = et.event_id and e.id = ${eventId}
      and e.checkin_closes_at > now()
  `);
}

export async function openCheckin(eventId: string) {
  const admin = await requireAdmin();
  const id = z.uuid().parse(eventId);
  await db.transaction(async (tx) => {
    const opened = await tx.execute(sql`
      update events set
        checkin_opens_at = now(),
        checkin_closes_at = now() + (checkin_closes_at - checkin_opens_at)
      where id = ${id} and deleted_at is null
        and not (now() >= checkin_opens_at and now() < checkin_closes_at)
      returning id
    `);
    if (opened.length === 0) return;
    await clearSnapshotsIfOpen(tx, id);
    await audit(tx, admin.id, "event.open_checkin", "event", id);
  });
  updateTag("scores");
  redirect(`/admin/events/${id}`);
}

export async function deleteEvent(eventId: string) {
  const admin = await requireAdmin();
  const id = z.uuid().parse(eventId);
  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .update(events)
      .set({ deletedAt: new Date() })
      .where(and(eq(events.id, id), isNull(events.deletedAt)))
      .returning({ title: events.title });
    if (deleted) {
      await audit(tx, admin.id, "event.delete", "event", id, deleted);
    }
  });
  updateTag("scores");
  redirect("/admin/events");
}

export async function addCheckin(
  eventId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ eventId: z.uuid(), userId: z.uuid() })
    .safeParse({ eventId, userId: formData.get("userId") });
  if (!parsed.success) return { message: "Choose a person." };
  const { userId } = parsed.data;

  const message = await db.transaction(async (tx) => {
    const [member] = await tx
      .select({ teamId: teamMemberships.teamId, name: users.name })
      .from(teamMemberships)
      .innerJoin(users, eq(users.id, teamMemberships.userId))
      .innerJoin(
        eventTeams,
        and(
          eq(eventTeams.teamId, teamMemberships.teamId),
          eq(eventTeams.eventId, parsed.data.eventId),
        ),
      )
      .innerJoin(
        events,
        and(eq(events.id, eventTeams.eventId), isNull(events.deletedAt)),
      )
      .where(eq(teamMemberships.userId, userId));
    if (!member) return "That person isn't in one of this event's teams.";
    const [added] = await tx
      .insert(checkins)
      .values({ eventId, userId, teamId: member.teamId, method: "manual" })
      .onConflictDoNothing()
      .returning({ id: checkins.id });
    if (!added) return "That person is already checked in.";
    await audit(tx, admin.id, "checkin.add", "checkin", added.id, {
      eventId,
      userId,
    });
    return null;
  });
  if (message) return { message };
  updateTag("scores");
  redirect(`/admin/events/${eventId}`);
}

export async function removeCheckin(eventId: string, checkinId: string) {
  const admin = await requireAdmin();
  const ids = z
    .object({ eventId: z.uuid(), checkinId: z.uuid() })
    .parse({ eventId, checkinId });
  await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(checkins)
      .where(
        and(eq(checkins.id, ids.checkinId), eq(checkins.eventId, ids.eventId)),
      )
      .returning({ userId: checkins.userId, method: checkins.method });
    if (removed) {
      await audit(tx, admin.id, "checkin.remove", "checkin", checkinId, {
        eventId,
        ...removed,
      });
    }
  });
  updateTag("scores");
  redirect(`/admin/events/${eventId}`);
}

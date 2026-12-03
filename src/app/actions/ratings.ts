"use server";

import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/lib/session";
import type { FormState } from "./auth";

const ratingSchema = z.object({
  eventId: z.uuid(),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(500, "Use at most 500 characters.")
    .transform((v) => v || null),
});

export async function saveRating(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = ratingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const long = parsed.error.issues.some((i) => i.path[0] === "comment");
    return {
      message: long ? "Use at most 500 characters." : "Choose 1 to 5 stars.",
    };
  }
  const { eventId, stars, comment } = parsed.data;

  // New within 24 hours of checking in; editable for 24 hours after that.
  const saved = await db.execute(sql`
    insert into ratings (event_id, user_id, stars, comment)
    select c.event_id, c.user_id, ${stars}, ${comment}
    from checkins c
    join events e on e.id = c.event_id and e.deleted_at is null
    left join ratings r on r.event_id = c.event_id and r.user_id = c.user_id
    where c.event_id = ${eventId} and c.user_id = ${user.id}
      and coalesce(r.created_at, c.created_at) > now() - interval '24 hours'
    on conflict (event_id, user_id) do update
      set stars = excluded.stars, comment = excluded.comment, updated_at = now()
    returning event_id
  `);
  if (saved.length === 0) {
    return { message: "This event can no longer be rated." };
  }
  return { done: true, message: "Thank you for your rating." };
}

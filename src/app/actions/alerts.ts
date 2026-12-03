"use server";

import { inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { alerts, pushSubscriptions, teams } from "@/db/schema";
import { audit } from "@/lib/audit";
import { isPushEndpoint, sendPush } from "@/lib/push";
import { broadcastAlertsChanged } from "@/lib/realtime";
import { requireAdmin, requireUser } from "@/lib/session";
import { fieldErrors } from "@/lib/validation";
import type { FormState } from "./auth";

const alertSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title.").max(80),
    body: z
      .string()
      .trim()
      .min(1, "Enter a message.")
      .max(280, "Use at most 280 characters."),
    priority: z.enum(["normal", "urgent"]),
    audience: z.enum(["all", "teams"]),
    teams: z.array(z.string().max(30)),
  })
  .refine((v) => v.audience === "all" || v.teams.length > 0, {
    path: ["teams"],
    message: "Choose at least one team.",
  });

export async function sendAlert(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = alertSchema.safeParse({
    ...Object.fromEntries(formData),
    teams: formData.getAll("teams"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { title, body, priority, audience } = parsed.data;

  let teamIds: string[] | null = null;
  if (audience === "teams") {
    const rows = await db
      .select({ id: teams.id })
      .from(teams)
      .where(inArray(teams.slug, parsed.data.teams));
    teamIds = rows.map((r) => r.id);
    if (!teamIds.length) return { errors: { teams: "Choose a team." } };
  }

  await db.transaction(async (tx) => {
    const [alert] = await tx
      .insert(alerts)
      .values({ title, body, priority, audienceTeamIds: teamIds, sentBy: admin.id })
      .returning({ id: alerts.id });
    await audit(tx, admin.id, "alert.send", "alert", alert.id, {
      title,
      priority,
      teams: audience === "all" ? "all" : parsed.data.teams,
    });
  });
  try {
    await broadcastAlertsChanged();
  } catch {
    // Open apps also check on a timer, so the alert still arrives.
    console.error("Realtime broadcast failed");
  }
  after(async () => {
    try {
      await sendPush(teamIds, { title, body, urgent: priority === "urgent" });
    } catch {
      console.error("Push sending failed");
    }
  });
  revalidatePath("/admin/alerts");
  return { done: true, message: "Alert sent." };
}

const idList = z.array(z.uuid()).min(1).max(100);

/** Only alerts the user can actually see are marked. */
async function mark(userId: string, ids: string[], dismiss: boolean) {
  const list = sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
  await db.execute(sql`
    insert into alert_reads (alert_id, user_id, dismissed_at)
    select a.id, ${userId}::uuid, ${dismiss ? sql`now()` : sql`null::timestamptz`}
    from alerts a
    left join team_memberships tm on tm.user_id = ${userId}
    where a.id in (${list})
      and (a.audience_team_ids is null or tm.team_id = any(a.audience_team_ids))
    on conflict (alert_id, user_id) do update
      set dismissed_at = coalesce(alert_reads.dismissed_at, excluded.dismissed_at)
  `);
}

export async function markAlertsSeen(ids: string[]) {
  const user = await requireUser();
  await mark(user.id, idList.parse(ids), false);
}

export async function dismissAlert(id: string) {
  const user = await requireUser();
  await mark(user.id, idList.parse([id]), true);
}

const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  p256dh: z.string().regex(/^[\w-]+=*$/).max(200),
  auth: z.string().regex(/^[\w-]+=*$/).max(100),
});

export async function savePushSubscription(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<boolean> {
  const user = await requireUser();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return false;
  await db
    .insert(pushSubscriptions)
    .values({ userId: user.id, ...parsed.data })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: user.id,
        p256dh: parsed.data.p256dh,
        auth: parsed.data.auth,
      },
    });
  return true;
}

export async function removePushSubscription(endpoint: string) {
  const user = await requireUser();
  await db.execute(
    sql`delete from push_subscriptions where endpoint = ${endpoint} and user_id = ${user.id}`,
  );
}

import { and, eq, inArray, isNull } from "drizzle-orm";
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions, teamMemberships, users } from "@/db/schema";

// Subscriptions come from browsers, so only real push services are contacted.
const HOSTS =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;

export function isPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

export async function sendPush(
  teamIds: string[] | null,
  message: { title: string; body: string; urgent: boolean },
) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const appUrl = process.env.APP_URL;
  if (!publicKey || !privateKey || !appUrl) return;

  const list = await db
    .select({
      id: pushSubscriptions.id,
      endpoint: pushSubscriptions.endpoint,
      p256dh: pushSubscriptions.p256dh,
      auth: pushSubscriptions.auth,
    })
    .from(pushSubscriptions)
    .innerJoin(
      users,
      and(eq(users.id, pushSubscriptions.userId), isNull(users.deactivatedAt)),
    )
    .leftJoin(teamMemberships, eq(teamMemberships.userId, users.id))
    .where(teamIds ? inArray(teamMemberships.teamId, teamIds) : undefined);

  const expired: string[] = [];
  for (let i = 0; i < list.length; i += 50) {
    await Promise.all(
      list.slice(i, i + 50).map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title: message.title, body: message.body }),
            {
              TTL: 60 * 60 * 24,
              urgency: message.urgent ? "high" : "normal",
              timeout: 10_000,
              vapidDetails: {
                // Push services insist on an https or mailto contact.
                subject: appUrl.startsWith("https://")
                  ? appUrl
                  : "https://example.com",
                publicKey,
                privateKey,
              },
            },
          );
        } catch (error) {
          const status =
            error instanceof webpush.WebPushError ? error.statusCode : 0;
          if (status === 404 || status === 410) expired.push(s.id);
        }
      }),
    );
  }
  if (expired.length) {
    await db
      .delete(pushSubscriptions)
      .where(inArray(pushSubscriptions.id, expired));
  }
}

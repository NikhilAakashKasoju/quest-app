// Checks the requirements' worked example and the scoring rules with tagged
// events and anonymous check-ins, then removes exactly those events.
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { inArray, like } from "drizzle-orm";
import { checkins, events, eventTeams, teams } from "../src/db/schema";
import { newEventCode } from "../src/lib/event-code";

config({ path: ".env.local", quiet: true });

async function main() {
  const { client, db } = await import("../src/db");
  const { queryTeamScores } = await import("../src/lib/scores");
  const tag = `score-test-${randomUUID().slice(0, 8)}`;
  const teamId = new Map(
    (await db.select().from(teams)).map((t) => [t.slug, t.id]),
  );
  const MINUTE = 60_000;

  async function addEvent(
    attendance: { slug: string; size: number | null; n: number }[],
    { weight = 1, closed = true, deleted = false } = {},
  ) {
    const now = Date.now();
    const opens = new Date(closed ? now - 60 * MINUTE : now - MINUTE);
    const [event] = await db
      .insert(events)
      .values({
        title: tag,
        venue: "Test",
        startsAt: new Date(opens.getTime() - 60 * MINUTE),
        endsAt: opens,
        code: newEventCode(),
        checkinOpensAt: opens,
        checkinClosesAt: new Date(opens.getTime() + 30 * MINUTE),
        weight,
        deletedAt: deleted ? new Date() : null,
      })
      .returning({ id: events.id });
    for (const { slug, size, n } of attendance) {
      const ids = { eventId: event.id, teamId: teamId.get(slug)! };
      await db.insert(eventTeams).values({ ...ids, teamSizeSnapshot: size });
      if (n) {
        await db
          .insert(checkins)
          .values(Array.from({ length: n }, () => ({ ...ids, method: "manual" as const })));
      }
    }
    return event.id;
  }

  let failures = 0;
  async function expectScores(name: string, expected: Record<string, number>) {
    const scores = await queryTeamScores();
    for (const [slug, value] of Object.entries(expected)) {
      const actual = scores.find((s) => s.slug === slug)?.score ?? NaN;
      const ok = Math.abs(actual - value) < 1e-9;
      if (!ok) failures++;
      console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${slug} ${actual} (expected ${value})`);
    }
    return scores;
  }

  try {
    if ((await queryTeamScores()).some((s) => s.events > 0)) {
      throw new Error("Real closed events exist, so this test would mix with them.");
    }
    for (const [bold, brave] of [[80, 76], [70, 66], [90, 86]]) {
      await addEvent([
        { slug: "bold", size: 100, n: bold },
        { slug: "brave", size: 95, n: brave },
      ]);
    }
    const scores = await expectScores("worked example", { bold: 80, brave: 80 });
    const tie = scores[0].slug === "bold" && scores[1].slug === "brave";
    if (!tie) failures++;
    console.log(`${tie ? "PASS" : "FAIL"} tie broken by total check-ins`);

    await addEvent([{ slug: "bold", size: 100, n: 5 }], { closed: false });
    await expectScores("open event ignored", { bold: 80 });
    await addEvent([{ slug: "bold", size: 100, n: 5 }], { deleted: true });
    await expectScores("deleted event ignored", { bold: 80 });
    await addEvent([{ slug: "bold", size: 100, n: 100 }], { weight: 2 });
    await expectScores("weight 2", { bold: 88 });
  } finally {
    const ids = (
      await db.select({ id: events.id }).from(events).where(like(events.title, tag))
    ).map((e) => e.id);
    if (ids.length) {
      await db.delete(checkins).where(inArray(checkins.eventId, ids));
      await db.delete(events).where(inArray(events.id, ids));
    }
    console.log(`Removed ${ids.length} test events.`);
    await client.end();
  }
  if (failures) process.exitCode = 1;
}

main().catch((error: unknown) => {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  console.error(cause instanceof Error ? cause.message : "Test failed");
  process.exit(1);
});

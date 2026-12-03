// Signs up 600 tagged test users concurrently, checks that team sizes stay
// within 1 of each other, then removes exactly those users.
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { like, sql } from "drizzle-orm";
import { teamMemberships, teams, users } from "../src/db/schema";

config({ path: ".env.local", quiet: true });

async function main() {
  const { client, db } = await import("../src/db");
  const { assignTeam } = await import("../src/lib/team-assignment");
  const run = randomUUID().slice(0, 8);
  const tag = `balance-test-${run}-`;
  try {
    const started = Date.now();
    await Promise.all(
      Array.from({ length: 600 }, (_, i) =>
        db.transaction(async (tx) => {
          const [user] = await tx
            .insert(users)
            .values({
              name: "Balance test",
              phone: "+910000000000",
              email: `${tag}${i}@example.invalid`,
              heartfulnessId: `T${run}${i}`.toUpperCase(),
              passwordHash: "!",
            })
            .returning({ id: users.id });
          await assignTeam(tx, user.id);
        }),
      ),
    );
    const rows = await db
      .select({ name: teams.name, size: sql<number>`count(${teamMemberships.userId})::int` })
      .from(teams)
      .leftJoin(teamMemberships, sql`${teamMemberships.teamId} = ${teams.id}`)
      .groupBy(teams.id);
    const sizes = rows.map((r) => r.size);
    const spread = Math.max(...sizes) - Math.min(...sizes);
    console.log(`Sizes: ${sizes.join(", ")}; ${Date.now() - started} ms`);
    console.log(spread <= 1 ? "PASS" : `FAIL: spread ${spread}`);
    if (spread > 1) process.exitCode = 1;
  } finally {
    const removed = await db
      .delete(users)
      .where(like(users.email, `${tag}%`))
      .returning({ id: users.id });
    console.log(`Removed ${removed.length} test users.`);
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error && error.cause instanceof Error ? error.cause.message : "Test failed");
  process.exit(1);
});

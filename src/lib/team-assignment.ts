import { and, eq, isNull, sql } from "drizzle-orm";
import type { db } from "@/db";
import { teamMemberships, teams, users } from "@/db/schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Balanced random: joins the smallest team, with ties broken at random. */
export async function assignTeam(tx: Transaction, userId: string) {
  // Held until commit, so simultaneous sign-ups are counted one at a time.
  await tx.select({ id: teams.id }).from(teams).orderBy(teams.id).for("update");

  const [smallest] = await tx
    .select({ id: teams.id })
    .from(teams)
    .leftJoin(teamMemberships, eq(teamMemberships.teamId, teams.id))
    .leftJoin(
      users,
      and(eq(users.id, teamMemberships.userId), isNull(users.deactivatedAt)),
    )
    .groupBy(teams.id)
    .orderBy(sql`count(${users.id})`, sql`random()`)
    .limit(1);
  if (!smallest) throw new Error("No teams exist. Run the seed script.");

  await tx.insert(teamMemberships).values({ userId, teamId: smallest.id });
}

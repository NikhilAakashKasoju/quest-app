import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "../lib/password";
import { TEAMS } from "../lib/teams";
import { email, heartfulnessId, newPassword, phone } from "../lib/validation";
import { teams, users } from "./schema";

config({ path: ".env.local", quiet: true });

const superAdminSchema = z.object({
  SUPER_ADMIN_NAME: z.string().trim().min(1),
  SUPER_ADMIN_HEARTFULNESS_ID: heartfulnessId,
  SUPER_ADMIN_PHONE: phone,
  SUPER_ADMIN_EMAIL: email,
  SUPER_ADMIN_PASSWORD: newPassword,
});

async function main() {
  // Validate before touching the database.
  const parsed = superAdminSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map(
      (i) => `  ${i.path.join(".")}: ${i.message}`,
    );
    throw new Error(`Fix these in .env.local:\n${problems.join("\n")}`);
  }
  const env = parsed.data;

  // Imported here because it reads DATABASE_URL on load.
  const { client, db } = await import("./index");

  try {
    const passwordHash = await hashPassword(env.SUPER_ADMIN_PASSWORD);

    await db.transaction(async (tx) => {
      await tx
        .insert(teams)
        .values([...TEAMS])
        .onConflictDoUpdate({
          target: teams.slug,
          set: {
            name: sql`excluded.name`,
            color: sql`excluded.color`,
            emblem: sql`excluded.emblem`,
            motto: sql`excluded.motto`,
          },
        });

      const details = {
        name: env.SUPER_ADMIN_NAME,
        phone: env.SUPER_ADMIN_PHONE,
        email: env.SUPER_ADMIN_EMAIL,
        role: "super_admin" as const,
      };
      // An existing password is kept, so re-seeding never undoes a change.
      await tx
        .insert(users)
        .values({
          ...details,
          heartfulnessId: env.SUPER_ADMIN_HEARTFULNESS_ID,
          passwordHash,
        })
        .onConflictDoUpdate({ target: users.heartfulnessId, set: details });
    });

    console.log(`Seeded ${TEAMS.length} teams and the super admin.`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  // Not the whole error: query errors include parameters.
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  console.error("Seed failed:", cause instanceof Error ? cause.message : "unknown error");
  process.exit(1);
});

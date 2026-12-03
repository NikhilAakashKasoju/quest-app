"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  pushSubscriptions,
  sessions,
  teamMemberships,
  teams,
  users,
} from "@/db/schema";
import { audit } from "@/lib/audit";
import { requireAdmin, requireSuperAdmin, requireUser } from "@/lib/session";
import type { FormState } from "./auth";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const uuid = z.uuid();

async function moveToTeam(
  tx: Tx,
  adminId: string,
  userId: string,
  team: { id: string; slug: string },
) {
  const [current] = await tx
    .select({ teamId: teamMemberships.teamId, slug: teams.slug })
    .from(teamMemberships)
    .innerJoin(teams, eq(teams.id, teamMemberships.teamId))
    .where(eq(teamMemberships.userId, userId));
  if (current?.teamId === team.id) return false;
  await tx
    .insert(teamMemberships)
    .values({ userId, teamId: team.id, assignedBy: adminId })
    .onConflictDoUpdate({
      target: teamMemberships.userId,
      set: { teamId: team.id, assignedBy: adminId, assignedAt: new Date() },
    });
  await audit(tx, adminId, "team.change", "user", userId, {
    from: current?.slug ?? null,
    to: team.slug,
  });
  return true;
}

export async function changeTeam(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      userIds: z.array(uuid).min(1).max(1000),
      team: z.string().min(1).max(30),
    })
    .safeParse({
      userIds: formData.getAll("userIds"),
      team: formData.get("team"),
    });
  if (!parsed.success) return { message: "Choose people and a team." };

  const moved = await db.transaction(async (tx) => {
    // The sign-up lock, so balancing never counts a half-finished move.
    const all = await tx
      .select({ id: teams.id, slug: teams.slug })
      .from(teams)
      .orderBy(teams.id)
      .for("update");
    const team = all.find((t) => t.slug === parsed.data.team);
    if (!team) return null;
    const existing = await tx
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.id, parsed.data.userIds));
    let count = 0;
    for (const { id } of existing) {
      if (await moveToTeam(tx, admin.id, id, team)) count++;
    }
    return count;
  });
  if (moved === null) return { message: "Choose a team." };
  updateTag("scores");
  revalidatePath("/admin", "layout");
  return {
    done: true,
    message: `Moved ${moved} ${moved === 1 ? "person" : "people"}.`,
  };
}

/** An admin joins a team, to take part as well. */
export async function joinTeam(slug: string) {
  const admin = await requireAdmin();
  await db.transaction(async (tx) => {
    const all = await tx
      .select({ id: teams.id, slug: teams.slug })
      .from(teams)
      .orderBy(teams.id)
      .for("update");
    const team = all.find((t) => t.slug === slug);
    if (team) await moveToTeam(tx, admin.id, admin.id, team);
  });
  updateTag("scores");
  revalidatePath("/", "layout");
}

/** Only for admins, and only themselves. Their past check-ins stay. */
export async function leaveTeam(slug: string) {
  const admin = await requireAdmin();
  await db.transaction(async (tx) => {
    const all = await tx
      .select({ id: teams.id, slug: teams.slug })
      .from(teams)
      .orderBy(teams.id)
      .for("update");
    const team = all.find((t) => t.slug === slug);
    if (!team) return;
    // Matching the team means an old page can't leave a newer one.
    const [left] = await tx
      .delete(teamMemberships)
      .where(
        and(
          eq(teamMemberships.userId, admin.id),
          eq(teamMemberships.teamId, team.id),
        ),
      )
      .returning({ teamId: teamMemberships.teamId });
    if (!left) return;
    await audit(tx, admin.id, "team.change", "user", admin.id, {
      from: team.slug,
      to: null,
    });
  });
  updateTag("scores");
  revalidatePath("/", "layout");
}

/** Admins manage participants; only a super admin manages admins. */
async function manageable(
  tx: Tx,
  actor: { id: string; role: string },
  userId: string,
) {
  const [target] = await tx
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, uuid.parse(userId)))
    .for("update");
  if (!target || target.id === actor.id || target.role === "super_admin") {
    return null;
  }
  if (target.role === "admin" && actor.role !== "super_admin") return null;
  return target;
}

export async function resetSessions(userId: string) {
  const admin = await requireAdmin();
  await db.transaction(async (tx) => {
    const target = await manageable(tx, admin, userId);
    if (!target) return;
    await tx.delete(sessions).where(eq(sessions.userId, target.id));
    await audit(tx, admin.id, "user.reset_sessions", "user", target.id);
  });
  revalidatePath(`/admin/people/${userId}`);
}

export async function setActive(userId: string, active: boolean) {
  const admin = await requireAdmin();
  await db.transaction(async (tx) => {
    const target = await manageable(tx, admin, userId);
    if (!target) return;
    await tx
      .update(users)
      .set({ deactivatedAt: active ? null : new Date() })
      .where(eq(users.id, target.id));
    if (!active) {
      await tx.delete(sessions).where(eq(sessions.userId, target.id));
      await tx
        .delete(pushSubscriptions)
        .where(eq(pushSubscriptions.userId, target.id));
    }
    await audit(
      tx,
      admin.id,
      active ? "user.reactivate" : "user.deactivate",
      "user",
      target.id,
    );
  });
  updateTag("scores");
  revalidatePath(`/admin/people/${userId}`);
}

export async function deleteAccount(userId: string) {
  const admin = await requireAdmin();
  await db.transaction(async (tx) => {
    const target = await manageable(tx, admin, userId);
    if (!target) return;
    // Check-ins stay, without the person, so scores don't change.
    await tx.delete(users).where(eq(users.id, target.id));
    await audit(tx, admin.id, "user.delete", "user", target.id);
  });
  updateTag("scores");
  redirect("/admin/people");
}

export async function setAdmin(userId: string, isAdmin: boolean) {
  const admin = await requireSuperAdmin();
  const id = uuid.parse(userId);
  await db.transaction(async (tx) => {
    const [changed] = await tx
      .update(users)
      .set({ role: isAdmin ? "admin" : "participant" })
      .where(
        and(
          eq(users.id, id),
          eq(users.role, isAdmin ? "participant" : "admin"),
          sql`${users.deactivatedAt} is null`,
        ),
      )
      .returning({ id: users.id });
    if (!changed) return;
    await audit(
      tx,
      admin.id,
      isAdmin ? "role.make_admin" : "role.remove_admin",
      "user",
      id,
    );
  });
  revalidatePath(`/admin/people/${userId}`);
}

export async function requestDeletion() {
  const user = await requireUser();
  await db
    .update(users)
    .set({ deletionRequestedAt: new Date() })
    .where(
      and(eq(users.id, user.id), sql`${users.deletionRequestedAt} is null`),
    );
  revalidatePath("/profile");
}

export async function cancelDeletionRequest() {
  const user = await requireUser();
  await db
    .update(users)
    .set({ deletionRequestedAt: null })
    .where(eq(users.id, user.id));
  revalidatePath("/profile");
}

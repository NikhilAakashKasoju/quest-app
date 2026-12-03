"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { hashAadhaar } from "@/lib/aadhaar";
import { sendPasswordResetEmail } from "@/lib/email";
import { hashPassword, verifyPassword } from "@/lib/password";
import { attempt, clearAttempts } from "@/lib/rate-limit";
import { createSession, endSession, requireUser } from "@/lib/session";
import { assignTeam } from "@/lib/team-assignment";
import { hashToken, newToken } from "@/lib/tokens";
import {
  type FieldErrors,
  fieldErrors,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation";

export type FormState = {
  errors?: FieldErrors;
  message?: string;
  done?: boolean;
};

const FIFTEEN_MINUTES = 15 * 60;

function isUniqueViolation(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined;
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "23505"
  );
}

export async function signup(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const input = parsed.data;

  const ids =
    input.idType === "heartfulness"
      ? { heartfulnessId: input.idNumber }
      : {
          aadhaarHash: hashAadhaar(input.idNumber),
          aadhaarLast4: input.idNumber.slice(-4),
        };
  // Before the transaction, so the team lock is held as briefly as possible.
  const passwordHash = await hashPassword(input.password);

  let userId: string;
  try {
    userId = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          name: input.name,
          phone: input.phone,
          email: input.email,
          ...ids,
          passwordHash,
          consentAt: new Date(),
        })
        .returning({ id: users.id });
      await assignTeam(tx, user.id);
      return user.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        message:
          "An account already exists with this ID or email. Log in, or reset your password.",
      };
    }
    // The error itself is not logged: query errors carry submitted values.
    console.error("Sign-up failed");
    return { message: "Something went wrong. Please try again." };
  }

  await createSession(userId, true);
  redirect("/reveal");
}

// Verified when no account matches, so both cases take the same time.
let dummyHash: Promise<string> | undefined;

export async function login(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const input = parsed.data;

  const [idColumn, idValue] =
    input.idType === "heartfulness"
      ? [users.heartfulnessId, input.idNumber]
      : [users.aadhaarHash, hashAadhaar(input.idNumber)];

  // Counted before checking, so parallel guesses can't slip past the limit.
  const limitKey = `login:${input.idType}:${idValue}`;
  if (!(await attempt(limitKey, 5, FIFTEEN_MINUTES))) {
    return {
      message: "Too many wrong attempts. Please try again in 15 minutes.",
    };
  }

  const [user] = await db
    .select({
      id: users.id,
      phone: users.phone,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(and(eq(idColumn, idValue), isNull(users.deactivatedAt)));

  const hash =
    user?.passwordHash ?? (await (dummyHash ??= hashPassword(newToken())));
  const passwordOk = await verifyPassword(hash, input.password);
  if (!user || !passwordOk || user.phone !== input.phone) {
    return { message: "Those details don't match an account." };
  }

  await clearAttempts(limitKey);
  await createSession(user.id, input.remember === "on");
  redirect("/home");
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function finishReveal() {
  const user = await requireUser();
  await db
    .update(users)
    .set({ teamRevealedAt: new Date() })
    .where(and(eq(users.id, user.id), isNull(users.teamRevealedAt)));
  redirect("/home");
}

export async function forgotPassword(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { email } = parsed.data;

  // After the response, so timing can't reveal whether the email exists.
  after(async () => {
    try {
      if (!(await attempt(`reset:${email}`, 3, FIFTEEN_MINUTES))) return;
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, email), isNull(users.deactivatedAt)));
      if (!user) return;

      const token = newToken();
      await db.insert(passwordResets).values({
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
      await sendPasswordResetEmail(email, token);
    } catch {
      console.error("Password reset email failed");
    }
  });

  return {
    done: true,
    message: "If that email is registered, we've sent a link.",
  };
}

export async function resetPassword(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const invalid = {
    message: "This link has expired or was already used. Ask for a new one.",
  };
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return errors.token ? invalid : { errors };
  }
  const { token, password } = parsed.data;
  const passwordHash = await hashPassword(password);

  const changed = await db.transaction(async (tx) => {
    // One statement claims the token, so it can only ever be used once.
    const [reset] = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(passwordResets.tokenHash, hashToken(token)),
          isNull(passwordResets.usedAt),
          gt(passwordResets.expiresAt, new Date()),
        ),
      )
      .returning({ userId: passwordResets.userId });
    if (!reset) return false;

    await tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, reset.userId));
    // Other outstanding links and every signed-in device stop working.
    await tx
      .delete(passwordResets)
      .where(
        and(
          eq(passwordResets.userId, reset.userId),
          isNull(passwordResets.usedAt),
        ),
      );
    await tx.delete(sessions).where(eq(sessions.userId, reset.userId));
    return true;
  });
  if (!changed) return invalid;

  return { done: true, message: "Your password has been changed." };
}

"use server";

import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { hashAadhaar } from "@/lib/aadhaar";
import { sendPasswordResetEmail } from "@/lib/email";
import { hashPassword, verifyPassword } from "@/lib/password";
import { attempt, clearAttempts } from "@/lib/rate-limit";
import {
  endSession,
  insertSession,
  requireUser,
  setSessionCookie,
} from "@/lib/session";
import { assignTeam } from "@/lib/team-assignment";
import { TimeoutError, withTimeout } from "@/lib/timeout";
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
  const started = Date.now();
  const passwordHash = await hashPassword(input.password);
  const hashed = Date.now();
  let step = "connect";

  let session: string;
  try {
    // One transaction, so nobody gets an account without being signed in.
    const work = db.transaction(async (tx) => {
      step = "limits";
      await tx.execute(
        sql`select set_config('lock_timeout', '8s', true), set_config('statement_timeout', '10s', true)`,
      );
      step = "user";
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
      // Before the team lock, so the lock is held as briefly as possible.
      step = "session";
      const value = await insertSession(tx, user.id, true);
      step = "team";
      await assignTeam(tx, user.id);
      step = "commit";
      return value;
    });
    session = await withTimeout(work, 15_000);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        message:
          "An account already exists with this ID or email. Log in, or reset your password.",
      };
    }
    // The error itself is not logged: query errors carry submitted values.
    console.error("Sign-up failed", {
      step,
      timedOut: error instanceof TimeoutError,
      hashMs: hashed - started,
      totalMs: Date.now() - started,
    });
    if (error instanceof TimeoutError) {
      return {
        message:
          "This is taking too long. Please try again. If it says your account exists, log in.",
      };
    }
    return { message: "Something went wrong. Please try again." };
  }

  const totalMs = Date.now() - started;
  if (totalMs > 3000) {
    console.warn("Slow sign-up", { hashMs: hashed - started, totalMs });
  }
  await setSessionCookie(session);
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
  const busy = { message: "This is taking too long. Please try again." };
  try {
    if (!(await attempt(limitKey, 5, FIFTEEN_MINUTES))) {
      return {
        message: "Too many wrong attempts. Please try again in 15 minutes.",
      };
    }
  } catch {
    // Without the limiter nobody gets in, rather than guesses being unlimited.
    console.error("Login limiter failed");
    return busy;
  }

  const query = db
    .select({
      id: users.id,
      phone: users.phone,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(and(eq(idColumn, idValue), isNull(users.deactivatedAt)));

  let user: Awaited<typeof query>[number] | undefined;
  try {
    [user] = await withTimeout(query.execute(), 10_000);
  } catch {
    console.error("Login lookup failed");
    return busy;
  }

  const hash =
    user?.passwordHash ?? (await (dummyHash ??= hashPassword(newToken())));
  const passwordOk = await verifyPassword(hash, input.password);
  if (!user || !passwordOk || user.phone !== input.phone) {
    return { message: "Those details don't match an account." };
  }

  try {
    await clearAttempts(limitKey);
  } catch {
    console.error("Login limiter failed");
  }
  let session: string;
  try {
    session = await withTimeout(
      insertSession(db, user.id, input.remember === "on"),
      10_000,
    );
  } catch {
    console.error("Login session failed");
    return busy;
  }
  await setSessionCookie(session);
  const next = formData.get("next");
  // Only the check-in link may be returned to, never an arbitrary address.
  if (typeof next === "string" && /^\/checkin\?code=[A-Z0-9]{6}$/.test(next)) {
    redirect(next);
  }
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

  const work = db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('lock_timeout', '8s', true), set_config('statement_timeout', '10s', true)`,
    );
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
  let changed: boolean;
  try {
    changed = await withTimeout(work, 15_000);
  } catch {
    console.error("Password reset failed");
    return { message: "This is taking too long. Please try again." };
  }
  if (!changed) return invalid;

  return { done: true, message: "Your password has been changed." };
}

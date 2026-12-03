import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { cancelDeletionRequest, requestDeletion } from "@/app/actions/people";
import { linkClass } from "@/components/button-styles";
import { AppearanceSetting } from "@/components/appearance-setting";
import { AttendanceRings } from "@/components/attendance-rings";
import { ConfirmButton } from "@/components/confirm-button";
import { MotionSetting } from "@/components/motion-setting";
import { PushSettings } from "@/components/push-settings";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attendanceRecord, getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";

export const metadata = { title: "Profile" };

async function Profile() {
  const user = await requireUser();
  const [[details], list] = await Promise.all([
    db
      .select({
        phone: users.phone,
        email: users.email,
        heartfulnessId: users.heartfulnessId,
        aadhaarLast4: users.aadhaarLast4,
        deletionRequestedAt: users.deletionRequestedAt,
      })
      .from(users)
      .where(eq(users.id, user.id)),
    getParticipantEvents(user.id),
  ]);
  const record = attendanceRecord(list);
  const rows = [
    details.heartfulnessId
      ? ["Heartfulness ID", details.heartfulnessId]
      : ["Aadhaar", `XXXX XXXX ${details.aadhaarLast4}`],
    ["Phone", details.phone],
    ["Email", details.email],
  ];
  return (
    <div
      className="flex w-full flex-col items-center gap-3"
      style={teamStyle(user.team?.slug)}
    >
      <div>
        <h1 className="font-display text-4xl break-words">{user.name}</h1>
        <p className="font-semibold text-[var(--c-text)]">
          {user.team?.name ?? "Not in a team"}
        </p>
      </div>
      <AttendanceRings {...record} />
      <p className="tabular">
        You&apos;ve attended {record.attended} of {record.assigned} events
      </p>
      <dl className="w-full">
        {rows.map(([term, value]) => (
          <div key={term} className="border-t border-line py-2">
            <dt className="text-sm text-muted">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <PushSettings />
      <AppearanceSetting />
      <MotionSetting />
      {details.deletionRequestedAt ? (
        <form action={cancelDeletionRequest}>
          <p>You asked for your account to be deleted.</p>
          <button type="submit" className={`${linkClass} px-2`}>
            Cancel request
          </button>
        </form>
      ) : (
        <form action={requestDeletion}>
          <ConfirmButton
            className={`${linkClass} px-2`}
            question="Ask the organisers to delete your account and personal data?"
          >
            Request account deletion
          </ConfirmButton>
        </form>
      )}
      <form action={logout}>
        <button type="submit" className={`${linkClass} px-2`}>
          Log out
        </button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense>
      <Profile />
    </Suspense>
  );
}

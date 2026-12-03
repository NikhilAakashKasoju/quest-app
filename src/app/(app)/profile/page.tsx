import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { cancelDeletionRequest, requestDeletion } from "@/app/actions/people";
import { linkClass } from "@/components/button-styles";
import { ConfirmButton } from "@/components/confirm-button";
import { PushSettings } from "@/components/push-settings";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attendanceRecord, getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";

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
    ["Name", user.name],
    ["Team", user.team?.name ?? "Not in a team"],
    details.heartfulnessId
      ? ["Heartfulness ID", details.heartfulnessId]
      : ["Aadhaar", `XXXX XXXX ${details.aadhaarLast4}`],
    ["Phone", details.phone],
    ["Email", details.email],
    ["Attendance", `${record.attended} of ${record.assigned} events`],
  ];
  return (
    <>
      <dl className="flex w-full flex-col gap-2">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-muted">{term}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <PushSettings />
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
    </>
  );
}

export default function ProfilePage() {
  return (
    <>
      <h1 className="font-display text-3xl">Profile</h1>
      <Suspense>
        <Profile />
      </Suspense>
    </>
  );
}

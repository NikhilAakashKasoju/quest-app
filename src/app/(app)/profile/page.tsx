import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { linkClass } from "@/components/button-styles";
import { db } from "@/db";
import { users } from "@/db/schema";
import { attendanceRecord, getParticipantEvents } from "@/lib/participant-events";
import { requireUser } from "@/lib/session";

async function Profile() {
  const user = await requireUser();
  const [[details], list] = await Promise.all([
    db
      .select({
        phone: users.phone,
        email: users.email,
        heartfulnessId: users.heartfulnessId,
        aadhaarLast4: users.aadhaarLast4,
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

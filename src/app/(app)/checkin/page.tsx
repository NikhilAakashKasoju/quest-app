import { redirect } from "next/navigation";
import { Suspense } from "react";
import { parseCheckinCode } from "@/lib/checkin-code";
import { getCurrentUser } from "@/lib/session";
import { teamStyle } from "@/lib/team-style";
import { CheckinForm } from "./checkin-form";

export const metadata = { title: "Check in" };

async function Checkin({
  searchParams,
}: {
  searchParams: PageProps<"/checkin">["searchParams"];
}) {
  const { code } = await searchParams;
  const linked = typeof code === "string" ? parseCheckinCode(code) : null;
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      linked
        ? `/login?next=${encodeURIComponent(`/checkin?code=${linked}`)}`
        : "/login",
    );
  }
  if (!user.team) return <p>You&apos;re not in a team, so you can&apos;t check in.</p>;
  return (
    <div
      className="flex w-full flex-col items-center gap-3"
      style={teamStyle(user.team.slug)}
    >
      <CheckinForm key={linked} linkedCode={linked} />
    </div>
  );
}

export default function CheckinPage({ searchParams }: PageProps<"/checkin">) {
  return (
    <>
      <h1 className="font-display text-4xl">Check in</h1>
      <Suspense>
        <Checkin searchParams={searchParams} />
      </Suspense>
    </>
  );
}

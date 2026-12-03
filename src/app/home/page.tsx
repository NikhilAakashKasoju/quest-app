import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { linkClass } from "@/components/button-styles";
import { Emblem } from "@/components/emblem";
import { APP_NAME } from "@/lib/brand";
import { requireUser } from "@/lib/session";
import type { TeamSlug } from "@/lib/teams";

async function Home() {
  const user = await requireUser();
  if (user.team && !user.teamRevealedAt) redirect("/reveal");
  const slug = user.team?.slug as TeamSlug | undefined;
  return (
    <>
      {slug && <Emblem team={slug} className="size-15" />}
      <h1
        className="font-display text-4xl"
        style={slug && { color: `var(--team-${slug}-text)` }}
      >
        {user.team?.name ?? APP_NAME}
      </h1>
      <p>
        {user.team ? `Welcome, ${user.name}` : "You're not in a team yet."}
      </p>
      <form action={logout}>
        <button type="submit" className={`${linkClass} px-2`}>
          Log out
        </button>
      </form>
    </>
  );
}

/** Signed-in placeholder; the full Home screen is Phase 3. */
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-3 py-6 text-center">
      <Suspense>
        <Home />
      </Suspense>
    </main>
  );
}

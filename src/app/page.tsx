import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { buttonClass, linkClass } from "@/components/button-styles";
import { HexagonMark } from "@/components/hexagon-mark";
import { APP_NAME } from "@/lib/brand";
import { getCurrentUser } from "@/lib/session";
import { TEAMS } from "@/lib/teams";

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/home");
  return null;
}

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-3 py-6 text-center">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="flex flex-col items-center gap-3">
        <HexagonMark className="size-22" />
        <h1 className="font-display text-5xl">{APP_NAME}</h1>
      </div>
      <ul className="grid w-full grid-cols-2 gap-2">
        {TEAMS.map((team) => (
          <li
            key={team.slug}
            className="rounded-card px-1 py-2 font-display text-lg"
            style={{
              color: `var(--team-${team.slug}-text)`,
              background: `var(--team-${team.slug}-tint)`,
            }}
          >
            {team.name}
          </li>
        ))}
      </ul>
      <div className="flex w-full flex-col gap-1">
        <Link href="/signup" className={buttonClass}>
          Sign up
        </Link>
        <Link href="/login" className={linkClass}>
          Log in
        </Link>
      </div>
    </main>
  );
}

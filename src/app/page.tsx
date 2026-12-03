import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { buttonClass, linkClass } from "@/components/button-styles";
import { ResonanceHexagon } from "@/components/resonance-hexagon";
import { APP_NAME } from "@/lib/brand";
import { getCurrentUser } from "@/lib/session";
import { TEAMS } from "@/lib/teams";

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/home");
  return null;
}

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-between gap-4 px-3 py-6 text-center">
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <div>
        <h1 className="font-display text-5xl">{APP_NAME}</h1>
        <p className="text-muted">Six facets, one whole.</p>
      </div>
      <ResonanceHexagon scores={TEAMS.map(() => 100)} className="w-full max-w-sm" />
      <p className="sr-only">
        Six teams: {TEAMS.map((team) => team.name).join(", ")}
      </p>
      <div className="rise flex w-full flex-col gap-1 [animation-delay:900ms]">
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

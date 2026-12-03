"use client";

import { AuthShell } from "@/components/auth-shell";
import { buttonClass } from "@/components/button-styles";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <AuthShell title="Something went wrong">
      <p className="text-center">Please try again in a moment.</p>
      <button type="button" className={buttonClass} onClick={() => retry()}>
        Try again
      </button>
    </AuthShell>
  );
}

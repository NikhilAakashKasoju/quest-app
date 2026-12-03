import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create your account · Quest App" };

export default function Page() {
  return (
    <AuthShell title="Create your account">
      <SignupForm />
    </AuthShell>
  );
}

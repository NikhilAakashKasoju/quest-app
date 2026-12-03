import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password · Quest App" };

export default function Page() {
  return (
    <AuthShell title="Forgot password">
      <ForgotPasswordForm />
    </AuthShell>
  );
}

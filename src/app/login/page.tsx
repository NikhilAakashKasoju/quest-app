import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Welcome back · Quest App" };

export default function Page() {
  return (
    <AuthShell title="Welcome back">
      <LoginForm />
    </AuthShell>
  );
}

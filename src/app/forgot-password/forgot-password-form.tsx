"use client";

import Link from "next/link";
import { forgotPassword } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Field, Message, useForm } from "@/components/form";

export function ForgotPasswordForm() {
  const { state, pending, formProps } = useForm(forgotPassword);
  return (
    <form {...formProps}>
      <Field label="Email address" name="email" type="email" required autoComplete="email" maxLength={254} error={state.errors?.email} />
      <Message state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <Link href="/login" className={linkClass}>
        Back to log in
      </Link>
    </form>
  );
}

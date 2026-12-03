"use client";

import Link from "next/link";
import { login } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Field, IdField, Message, useForm } from "@/components/form";

export function LoginForm() {
  const { state, pending, formProps } = useForm(login);
  return (
    <form
      {...formProps}
      onSubmit={(event) => {
        // Where to return after logging in from a check-in link. Checked again
        // on the server.
        const next = new URLSearchParams(window.location.search).get("next");
        const field = event.currentTarget.elements.namedItem("next");
        if (next && field instanceof HTMLInputElement) field.value = next;
        formProps.onSubmit(event);
      }}
    >
      <input type="hidden" name="next" />
      <IdField error={state.errors?.idNumber} />
      <Field label="Phone number (+91)" name="phone" type="tel" required autoComplete="tel-national" maxLength={16} error={state.errors?.phone} />
      <Field label="Password" name="password" type="password" required autoComplete="current-password" maxLength={128} error={state.errors?.password} />
      <label className="flex min-h-6 items-center justify-center gap-1">
        <input type="checkbox" name="remember" defaultChecked className="size-3 accent-ink" />
        Keep me signed in
      </label>
      <Message state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Logging in…" : "Log in"}
      </button>
      <Link href="/forgot-password" className={linkClass}>
        Forgot password
      </Link>
      <Link href="/signup" className={linkClass}>
        Create an account
      </Link>
    </form>
  );
}

"use client";

import Link from "next/link";
import { type FormState, resetPassword } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import { Message, NewPasswordFields, useForm } from "@/components/form";

// The token sits after the # in the link, which only the browser can read.
async function submit(state: FormState, data: FormData) {
  data.set("token", window.location.hash.slice(1));
  return resetPassword(state, data);
}

export function ResetPasswordForm() {
  const { state, pending, formProps } = useForm(submit);
  if (state.done) {
    return (
      <div className="flex w-full flex-col gap-2">
        <Message state={state} />
        <Link href="/login" className={buttonClass}>
          Log in
        </Link>
      </div>
    );
  }
  return (
    <form {...formProps}>
      <NewPasswordFields errors={state.errors} />
      <Message state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : "Set new password"}
      </button>
      <Link href="/forgot-password" className={linkClass}>
        Ask for a new link
      </Link>
    </form>
  );
}

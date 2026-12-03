"use client";

import Link from "next/link";
import { signup } from "@/app/actions/auth";
import { buttonClass, linkClass } from "@/components/button-styles";
import {
  Field,
  IdField,
  Message,
  NewPasswordFields,
  useForm,
} from "@/components/form";

export function SignupForm() {
  const { state, pending, formProps } = useForm(signup);
  const errors = state.errors;
  return (
    <form {...formProps}>
      <Field label="Full name" name="name" required autoComplete="name" maxLength={100} error={errors?.name} />
      <IdField error={errors?.idNumber} />
      <Field label="Phone number (+91)" name="phone" type="tel" required autoComplete="tel-national" maxLength={16} error={errors?.phone} />
      <Field
        label="Email address"
        name="email"
        type="email"
        required
        autoComplete="email"
        maxLength={254}
        hint="Only for password reset and important notices."
        error={errors?.email}
      />
      <NewPasswordFields errors={errors} />
      <label className="flex min-h-6 items-start gap-1 text-sm">
        <input
          type="checkbox"
          name="consent"
          required
          aria-invalid={errors?.consent ? true : undefined}
          className="mt-0.5 size-3 shrink-0 accent-ink"
        />
        <span>
          I agree that Quest App may collect my name, ID, phone, email, team,
          attendance, ratings and comments to run the event and contact me.
          Organisers can see them, except that only the last 4 digits of an
          Aadhaar number are kept readable. Data is stored in Japan and erased
          when it is no longer used. I can ask for deletion at any time.
          {errors?.consent && (
            <strong className="block">⚠ {errors.consent}</strong>
          )}
        </span>
      </label>
      <Message state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Creating your account…" : "Sign up"}
      </button>
      <Link href="/login" className={linkClass}>
        I already have an account
      </Link>
    </form>
  );
}

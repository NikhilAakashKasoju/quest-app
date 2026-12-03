"use client";

import { startTransition, useActionState, useId, useState } from "react";
import type { FormState } from "@/app/actions/auth";
import { linkClass } from "./button-styles";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

/** Submits without clearing what was typed when there is an error. */
export function useForm(action: Action) {
  const [state, formAction, pending] = useActionState(action, {});
  return {
    state,
    pending,
    formProps: {
      action: formAction,
      noValidate: true,
      className: "flex w-full flex-col gap-2",
      onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      },
    },
  };
}

export function Message({ state }: { state: FormState }) {
  const count = Object.keys(state.errors ?? {}).length;
  const text =
    state.message ??
    (count ? "Please check the highlighted fields." : undefined);
  return (
    <p
      role="status"
      className={text ? "rounded-control border p-1.5 text-center" : "sr-only"}
    >
      {text}
    </p>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
  ...input
}: React.ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-0.5">
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className="min-h-6 w-full rounded-control border border-muted bg-transparent px-1.5 file:mr-1 file:cursor-pointer file:underline [&[type=file]]:py-1.5 aria-invalid:border-2 aria-invalid:border-ink"
      />
      {note && (
        <p
          id={`${id}-note`}
          className={error ? "text-sm font-semibold" : "text-sm text-muted"}
        >
          {error && <span aria-hidden="true">⚠ </span>}
          {note}
        </p>
      )}
      {children}
    </div>
  );
}

/** Heartfulness ID, or Aadhaar for people without one. */
export function IdField({ error }: { error?: string }) {
  const [type, setType] = useState<"heartfulness" | "aadhaar">("heartfulness");
  const isAadhaar = type === "aadhaar";
  return (
    <div className="flex flex-col">
      <input type="hidden" name="idType" value={type} />
      <Field
        key={type}
        label={isAadhaar ? "Aadhaar number" : "Heartfulness ID"}
        name="idNumber"
        required
        autoComplete="off"
        autoCapitalize={isAadhaar ? undefined : "characters"}
        spellCheck={false}
        inputMode={isAadhaar ? "numeric" : undefined}
        maxLength={isAadhaar ? 14 : 20}
        error={error}
      />
      <button
        type="button"
        className={`${linkClass} self-center text-sm`}
        onClick={() => setType(isAadhaar ? "heartfulness" : "aadhaar")}
      >
        {isAadhaar
          ? "I have a Heartfulness ID"
          : "I don't have a Heartfulness ID"}
      </button>
    </div>
  );
}

const STRENGTH = ["Too short", "Weak", "Fair", "Good", "Strong"];

function strengthOf(password: string) {
  if (password.length < 8) return 0;
  if (new Set(password).size < 5) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z\d]/].filter((r) =>
    r.test(password),
  ).length;
  return Math.max(1, kinds - 1 + (password.length >= 12 ? 1 : 0));
}

export function NewPasswordFields({
  errors,
}: {
  errors?: FormState["errors"];
}) {
  const [password, setPassword] = useState("");
  const strength = strengthOf(password);
  return (
    <>
      <Field
        label="Password"
        name="password"
        type="password"
        required
        autoComplete="new-password"
        maxLength={128}
        hint="At least 8 characters."
        error={errors?.password}
        onChange={(event) => setPassword(event.target.value)}
      >
        {password && (
          <div className="flex items-center gap-1 text-sm">
            <div className="grid flex-1 grid-cols-4 gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`h-0.5 rounded-control bg-ink ${step <= strength ? "" : "opacity-20"}`}
                />
              ))}
            </div>
            <span role="status">{STRENGTH[strength]}</span>
          </div>
        )}
      </Field>
      <Field
        label="Retype password"
        name="confirmPassword"
        type="password"
        required
        autoComplete="new-password"
        maxLength={128}
        error={errors?.confirmPassword}
      />
    </>
  );
}

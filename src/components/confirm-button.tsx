"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ConfirmDialog } from "./confirm-dialog";

/** A submit button that asks first. */
export function ConfirmButton({
  question,
  className,
  danger,
  label,
  action,
  children,
}: {
  question: string;
  className?: string;
  danger?: boolean;
  /** For a button that shows only an icon */
  label?: string;
  /** The dialog's button, when it isn't the same words */
  action?: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  const button = useRef<HTMLButtonElement>(null);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        ref={button}
        type="submit"
        disabled={pending}
        className={className}
        aria-label={label}
        onClick={(event) => {
          event.preventDefault();
          setAsking(true);
        }}
      >
        {children}
      </button>
      {asking && (
        <ConfirmDialog
          question={question}
          action={action ?? (typeof children === "string" ? children : "Continue")}
          danger={danger}
          onConfirm={() => button.current?.form?.requestSubmit()}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}

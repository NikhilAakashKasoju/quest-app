"use client";

import { useEffect, useId, useRef } from "react";
import { dangerClass, primaryClass, secondaryClass } from "./button-styles";

/** A question before something that can't be taken back. Escape cancels. */
export function ConfirmDialog({
  question,
  action,
  danger = false,
  onConfirm,
  onClose,
}: {
  question: string;
  action: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  // The first sentence asks; the rest explains.
  const [, title, rest] = question.match(/^(.+?[?.])\s*([\s\S]*)$/) ?? [
    "",
    question,
    "",
  ];
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-card border border-line bg-surface p-0 text-left text-ink backdrop:bg-backdrop"
    >
      <div className="flex flex-col gap-1 p-3">
        <h2 id={id} className="font-display text-xl break-words">
          {title}
        </h2>
        {rest && <p className="text-muted">{rest}</p>}
        <div className="mt-2 flex flex-wrap justify-end gap-1">
          <button
            type="button"
            autoFocus
            className={secondaryClass}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className={danger ? dangerClass : primaryClass}
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
          >
            {action}
          </button>
        </div>
      </div>
    </dialog>
  );
}

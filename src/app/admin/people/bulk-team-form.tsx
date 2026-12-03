"use client";

import { useEffect, useRef, useState } from "react";
import { changeTeam } from "@/app/actions/people";
import {
  inputClass,
  primaryClass,
  secondaryClass,
} from "@/components/button-styles";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Message, useForm } from "@/components/form";
import { TEAMS } from "@/lib/teams";

/** Wraps the table: its checkboxes choose who moves. */
export function BulkTeamForm({
  children,
  userId,
}: {
  children?: React.ReactNode;
  userId?: string;
}) {
  const { state, pending, formProps } = useForm(changeTeam);
  const form = useRef<HTMLFormElement>(null);
  const confirmed = useRef(false);
  const [selected, setSelected] = useState(0);
  const [handled, setHandled] = useState(state);
  const [question, setQuestion] = useState<string>();

  // Once moved, nobody stays selected for the next move.
  if (state !== handled) {
    setHandled(state);
    if (state.done) setSelected(0);
  }
  useEffect(() => {
    if (state.done) form.current?.reset();
  }, [state]);

  const boxes = () =>
    [
      ...(form.current?.querySelectorAll<HTMLInputElement>(
        "input[type=checkbox][name=userIds]",
      ) ?? []),
    ];

  const controls = (
    <div className="flex flex-wrap items-center gap-1">
      <div className="w-24">
        <select
          name="team"
          aria-label={userId ? "Move to team" : "Move selected to"}
          defaultValue=""
          className={inputClass}
        >
          <option value="">Choose a team</option>
          {TEAMS.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className={userId ? secondaryClass : primaryClass}
      >
        {pending ? "Moving…" : "Move"}
      </button>
    </div>
  );

  return (
    <form
      {...formProps}
      ref={form}
      className="flex w-full flex-col"
      onChange={(event) => {
        const box = event.target as unknown as HTMLInputElement;
        if (box.dataset.selectAll !== undefined) {
          for (const other of boxes()) other.checked = box.checked;
        }
        setSelected(boxes().filter((other) => other.checked).length);
      }}
      onSubmit={(event) => {
        const data = new FormData(event.currentTarget);
        const people = data.getAll("userIds").length;
        const team = TEAMS.find((t) => t.slug === data.get("team"))?.name;
        if (people > 0 && team && !confirmed.current) {
          event.preventDefault();
          setQuestion(
            `Move ${people} ${people === 1 ? "person" : "people"} to ${team}? Past check-ins stay with their old team.`,
          );
          return;
        }
        confirmed.current = false;
        formProps.onSubmit(event);
      }}
    >
      {userId ? (
        <>
          <input type="hidden" name="userIds" value={userId} />
          {controls}
        </>
      ) : (
        <>
          {children}
          <div
            hidden={selected === 0}
            className="sticky bottom-0 z-10 flex-wrap items-center justify-between gap-1 border-t border-ink bg-surface p-2 not-[[hidden]]:flex"
          >
            <p className="tabular font-medium" role="status">
              {selected} selected
              <button
                type="button"
                className="ml-1 min-h-5.5 cursor-pointer text-sm font-normal underline underline-offset-4"
                onClick={() => {
                  form.current?.reset();
                  setSelected(0);
                }}
              >
                Clear
              </button>
            </p>
            {controls}
          </div>
        </>
      )}
      <div className={state.message ? (userId ? "pt-1" : "p-2") : ""}>
        <Message state={state} />
      </div>
      {question && (
        <ConfirmDialog
          question={question}
          action="Move"
          onConfirm={() => {
            confirmed.current = true;
            form.current?.requestSubmit();
          }}
          onClose={() => setQuestion(undefined)}
        />
      )}
    </form>
  );
}

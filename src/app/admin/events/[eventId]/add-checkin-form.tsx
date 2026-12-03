"use client";

import { useState } from "react";
import type { FormState } from "@/app/actions/auth";
import { inputClass, primaryClass } from "@/components/button-styles";
import { Message, useForm } from "@/components/form";

type Person = { id: string; name: string; team: string; phone: string };
const SHOWN = 6;

/** Search, choose one person, add. */
export function AddCheckinForm({
  action,
  people,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  people: Person[];
}) {
  const { state, pending, formProps } = useForm(action);
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState("");
  const wanted = query.trim().toLowerCase();
  const matches = wanted
    ? people.filter((p) =>
        `${p.name} ${p.phone} ${p.team}`.toLowerCase().includes(wanted),
      )
    : [];
  const shown = matches.slice(0, SHOWN);
  const ready = shown.some((p) => p.id === chosen);
  return (
    <form {...formProps} className="flex flex-col gap-1">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter searches; it never submits a half-made choice.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        placeholder="Name, phone or team"
        aria-label="Find a person who hasn't checked in"
        className={inputClass}
      />
      {wanted && (
        <fieldset>
          <legend className="sr-only">People</legend>
          {shown.map((p) => (
            <label
              key={p.id}
              className="flex min-h-6 cursor-pointer items-center gap-1 rounded-control px-1 text-sm has-checked:bg-ink/8"
            >
              <input
                type="radio"
                name="userId"
                value={p.id}
                checked={chosen === p.id}
                onChange={() => setChosen(p.id)}
                className="size-2.5 accent-ink"
              />
              <span className="min-w-0">
                <span className="block font-medium break-words">{p.name}</span>
                <span className="tabular text-muted">
                  {p.team} · {p.phone}
                </span>
              </span>
            </label>
          ))}
          <p role="status" className="px-1 text-sm text-muted">
            {matches.length === 0 && "Nobody matches, or they already checked in."}
            {matches.length > SHOWN &&
              `${matches.length - SHOWN} more. Type more of the name.`}
          </p>
        </fieldset>
      )}
      <Message state={state} />
      <button
        type="submit"
        disabled={pending || !ready}
        className={primaryClass}
      >
        {pending ? "Adding…" : "Add check-in"}
      </button>
    </form>
  );
}

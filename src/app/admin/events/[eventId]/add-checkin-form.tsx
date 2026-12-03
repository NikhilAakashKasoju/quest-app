"use client";

import type { FormState } from "@/app/actions/auth";
import { linkClass } from "@/components/button-styles";
import { Message, useForm } from "@/components/form";

export function AddCheckinForm({
  action,
  people,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  people: { id: string; name: string; team: string; phone: string }[];
}) {
  const { state, pending, formProps } = useForm(action);
  return (
    <form {...formProps} className="flex max-w-md flex-col gap-1">
      <label className="flex flex-col gap-0.5">
        Add a check-in by hand
        <select
          name="userId"
          required
          defaultValue=""
          className="min-h-6 rounded-control border border-muted bg-surface px-1"
        >
          <option value="" disabled>
            Choose a person
          </option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name} · {person.team} · {person.phone}
            </option>
          ))}
        </select>
      </label>
      <Message state={state} />
      <button type="submit" disabled={pending} className={linkClass}>
        Add check-in
      </button>
    </form>
  );
}

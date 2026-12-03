"use client";

import { changeTeam } from "@/app/actions/people";
import { linkClass } from "@/components/button-styles";
import { Message, useForm } from "@/components/form";
import { Select } from "@/components/select";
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
  return (
    <form
      {...formProps}
      onSubmit={(event) => {
        const data = new FormData(event.currentTarget);
        const count = data.getAll("userIds").length;
        const team = TEAMS.find((t) => t.slug === data.get("team"))?.name;
        if (
          count > 0 &&
          team &&
          !window.confirm(
            `Move ${count} ${count === 1 ? "person" : "people"} to ${team}? Past check-ins stay with their old team.`,
          )
        ) {
          event.preventDefault();
          return;
        }
        formProps.onSubmit(event);
      }}
    >
      {userId && <input type="hidden" name="userIds" value={userId} />}
      {children}
      <div className="flex flex-wrap items-end gap-1">
        <Select
          label={userId ? "Move to team" : "Move selected to"}
          name="team"
          defaultValue=""
          options={[
            ["", "Choose a team"],
            ...TEAMS.map((t) => [t.slug, t.name] as const),
          ]}
        />
        <button type="submit" disabled={pending} className={`${linkClass} px-1`}>
          Move
        </button>
      </div>
      <Message state={state} />
    </form>
  );
}

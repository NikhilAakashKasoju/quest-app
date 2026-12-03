import { linkClass } from "@/components/button-styles";
import { Select } from "@/components/select";
import type { PeopleFilter } from "@/lib/people";
import { TEAMS } from "@/lib/teams";

const inputClass =
  "min-h-6 rounded-control border border-muted bg-transparent px-1";

/** A plain GET form, so filters live in the address and carry into exports. */
export function FilterForm({ filter }: { filter: PeopleFilter }) {
  return (
    <form className="flex flex-wrap items-end gap-1">
      <label className="flex flex-col gap-0.5 text-sm">
        Search
        <input
          type="search"
          name="q"
          defaultValue={filter.q}
          maxLength={100}
          placeholder="Name, email, phone or ID"
          className={inputClass}
        />
      </label>
      <Select
        label="Team"
        name="team"
        defaultValue={filter.team}
        options={[
          ["", "All"],
          ...TEAMS.map((t) => [t.slug, t.name] as const),
          ["none", "No team"],
        ]}
      />
      <Select
        label="Attendance"
        name="attendance"
        defaultValue={filter.attendance}
        options={[
          ["", "Any"],
          ["some", "Attended at least one"],
          ["none", "Attended none"],
        ]}
      />
      <Select
        label="Status"
        name="status"
        defaultValue={filter.status}
        options={[
          ["", "All"],
          ["active", "Active"],
          ["deactivated", "Deactivated"],
          ["deletion", "Deletion requested"],
        ]}
      />
      <label className="flex flex-col gap-0.5 text-sm">
        Signed up from
        <input type="date" name="from" defaultValue={filter.from} className={inputClass} />
      </label>
      <label className="flex flex-col gap-0.5 text-sm">
        Signed up to
        <input type="date" name="to" defaultValue={filter.to} className={inputClass} />
      </label>
      <input type="hidden" name="sort" value={filter.sort} />
      <input type="hidden" name="dir" value={filter.dir} />
      <button type="submit" className={`${linkClass} px-1`}>
        Apply
      </button>
    </form>
  );
}

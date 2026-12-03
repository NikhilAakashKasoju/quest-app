import Link from "next/link";
import { Icon } from "@/components/admin/icon";
import {
  inputClass,
  primaryClass,
  secondaryClass,
} from "@/components/button-styles";
import { Select } from "@/components/select";
import { type PeopleFilter, ROLE_NAMES } from "@/lib/people";
import { TEAMS } from "@/lib/teams";

/** A plain GET form, so filters live in the address and carry into exports. */
export function FilterForm({ filter }: { filter: PeopleFilter }) {
  const more = [
    filter.attendance,
    filter.status,
    filter.role,
    filter.from,
    filter.to,
  ].filter(Boolean).length;
  const any = more > 0 || filter.q !== "" || filter.team !== "";
  return (
    <form className="flex flex-col gap-1 border-b border-line p-2">
      <div className="flex flex-wrap gap-1">
        <label className="relative min-w-28 flex-1">
          <span className="sr-only">Search</span>
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-1.5 size-2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            name="q"
            defaultValue={filter.q}
            maxLength={100}
            placeholder="Name, email, phone or ID"
            className={`${inputClass} pl-4.5`}
          />
        </label>
        <div className="w-20">
          <select
            name="team"
            aria-label="Team"
            defaultValue={filter.team}
            className={inputClass}
          >
            <option value="">All teams</option>
            {TEAMS.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
            <option value="none">No team</option>
          </select>
        </div>
        <button type="submit" className={primaryClass}>
          Search
        </button>
        {any && (
          <Link href="/admin/people" className={secondaryClass}>
            Clear
          </Link>
        )}
      </div>
      <details open={more > 0}>
        <summary className="inline-flex min-h-5.5 cursor-pointer items-center text-sm underline underline-offset-4">
          More filters{more > 0 && ` (${more} on)`}
        </summary>
        <div className="grid gap-1 pt-1 sm:grid-cols-2 xl:grid-cols-5">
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
          <Select
            label="Role"
            name="role"
            defaultValue={filter.role}
            options={[["", "All"], ...Object.entries(ROLE_NAMES)]}
          />
          <label className="flex min-w-0 flex-col gap-0.5 text-sm">
            <span className="text-muted">Signed up from</span>
            <input type="date" name="from" defaultValue={filter.from} className={inputClass} />
          </label>
          <label className="flex min-w-0 flex-col gap-0.5 text-sm">
            <span className="text-muted">Signed up to</span>
            <input type="date" name="to" defaultValue={filter.to} className={inputClass} />
          </label>
        </div>
      </details>
      <input type="hidden" name="sort" value={filter.sort} />
      <input type="hidden" name="dir" value={filter.dir} />
    </form>
  );
}

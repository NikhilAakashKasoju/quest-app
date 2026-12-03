import Link from "next/link";
import { Suspense } from "react";
import { linkClass } from "@/components/button-styles";
import { TeamChip } from "@/components/team-chip";
import {
  displayId,
  listPeople,
  parsePeopleFilter,
  type PeopleFilter,
  ROLE_NAMES,
} from "@/lib/people";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { BulkTeamForm } from "./bulk-team-form";
import { FilterForm } from "./filter-form";

export const metadata = { title: "People" };

const PAGE_SIZE = 50;

const COLUMNS: [label: string, sort?: PeopleFilter["sort"]][] = [
  ["Name", "name"],
  ["Team", "team"],
  ["Phone"],
  ["Email"],
  ["ID"],
  ["Signed up", "signup"],
  ["Attended", "attended"],
  ["Last active", "active"],
  ["Role", "role"],
];

type Props = PageProps<"/admin/people">;

async function People({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const filter = parsePeopleFilter(params);
  const page = Math.max(1, Math.trunc(Number(params.page)) || 1);
  const people = await listPeople(filter, {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const total = people[0]?.total ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);
  const link = (change: Record<string, string>, path = "/admin/people") => {
    const all = Object.entries({ ...filter, ...change }).filter(([, v]) => v);
    return `${path}?${new URLSearchParams(all)}`;
  };
  return (
    <>
      <FilterForm key={JSON.stringify(filter)} filter={filter} />
      <div className="flex flex-wrap gap-x-2 text-sm">
        <span className="flex min-h-6 items-center">{total} people</span>
        {["csv", "xlsx", "pdf"].map((format) => (
          <a
            key={format}
            href={link({ format }, "/admin/exports/users")}
            className={linkClass}
          >
            Export {format.toUpperCase()}
          </a>
        ))}
      </div>
      <BulkTeamForm>
        <div
          role="region"
          aria-label="People"
          tabIndex={0}
          className="overflow-x-auto"
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-muted">
                <th scope="col" className="p-1">
                  <span className="sr-only">Select</span>
                </th>
                {COLUMNS.map(([label, sort]) => {
                  const current = sort !== undefined && sort === filter.sort;
                  const next = current && filter.dir === "asc" ? "desc" : "asc";
                  return (
                    <th
                      key={label}
                      scope="col"
                      aria-sort={
                        current
                          ? filter.dir === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                      className="p-1 font-semibold whitespace-nowrap"
                    >
                      {sort ? (
                        <Link href={link({ sort, dir: next })} className={linkClass}>
                          {label}
                          {current && (filter.dir === "asc" ? " ↑" : " ↓")}
                        </Link>
                      ) : (
                        label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.id} className="border-b border-muted">
                  <td className="p-1">
                    <label className="flex size-6 items-center justify-center">
                      <input
                        type="checkbox"
                        name="userIds"
                        value={p.id}
                        aria-label={`Select ${p.name}`}
                        className="size-3 accent-ink"
                      />
                    </label>
                  </td>
                  <td className="p-1">
                    <Link href={`/admin/people/${p.id}`} className={linkClass}>
                      {p.name}
                    </Link>
                    {p.deactivatedAt && <div className="text-muted">Deactivated</div>}
                    {p.deletionRequestedAt && (
                      <div className="text-muted">Deletion requested</div>
                    )}
                  </td>
                  <td className="p-1">
                    {p.teamSlug && p.teamName ? (
                      <TeamChip slug={p.teamSlug} name={p.teamName} />
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="tabular p-1 whitespace-nowrap">{p.phone}</td>
                  <td className="p-1">{p.email}</td>
                  <td className="tabular p-1 whitespace-nowrap">{displayId(p)}</td>
                  <td className="p-1 whitespace-nowrap">{formatDateTime(p.createdAt)}</td>
                  <td className="tabular p-1">{p.attended}</td>
                  <td className="p-1 whitespace-nowrap">
                    {p.lastActiveAt ? formatDateTime(p.lastActiveAt) : "–"}
                  </td>
                  <td className="p-1 whitespace-nowrap">{ROLE_NAMES[p.role]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </BulkTeamForm>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex gap-2">
          {page > 1 && (
            <Link href={link({ page: String(page - 1) })} className={linkClass}>
              Previous
            </Link>
          )}
          <span className="tabular flex min-h-6 items-center">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={link({ page: String(page + 1) })} className={linkClass}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function PeoplePage({ searchParams }: Props) {
  return (
    <>
      <h1 className="font-display text-3xl">People</h1>
      <Suspense>
        <People searchParams={searchParams} />
      </Suspense>
    </>
  );
}

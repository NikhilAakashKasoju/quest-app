import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/admin/icon";
import {
  Avatar,
  Badge,
  Empty,
  PageHeader,
  Pager,
  TableFrame,
} from "@/components/admin/ui";
import { secondaryClass } from "@/components/button-styles";
import { TeamChip } from "@/components/team-chip";
import {
  displayId,
  listPeople,
  parsePeopleFilter,
  type PeopleFilter,
  ROLE_NAMES,
} from "@/lib/people";
import { requireAdmin } from "@/lib/session";
import { dateParts, formatTime } from "@/lib/time";
import { BulkTeamForm } from "./bulk-team-form";
import { FilterForm } from "./filter-form";

export const metadata = { title: "People" };

const PAGE_SIZE = 50;

const COLUMNS: [
  label: string,
  sort: PeopleFilter["sort"] | null,
  className?: string,
][] = [
  ["Name", "name"],
  ["Team", "team", "hidden sm:table-cell"],
  ["Contact", null, "hidden lg:table-cell"],
  ["Attended", "attended", "text-right"],
  ["Signed up", "signup", "hidden lg:table-cell"],
  ["Last active", "active", "hidden md:table-cell"],
  ["Role", "role", "hidden md:table-cell"],
];

function When({ date }: { date: Date }) {
  const { day, month } = dateParts(date);
  return (
    <>
      <span className="block">
        {day} {month}
      </span>
      <span className="text-muted">{formatTime(date)}</span>
    </>
  );
}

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
    <section className="rounded-card border border-line bg-surface">
      <FilterForm key={JSON.stringify(filter)} filter={filter} />
      <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1">
        <p className="tabular text-sm">
          <strong>{total}</strong> {total === 1 ? "person" : "people"}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-sm text-muted">Export this list</span>
          {["csv", "xlsx", "pdf"].map((format) => (
            <a
              key={format}
              href={link({ format }, "/admin/exports/users")}
              className={secondaryClass}
            >
              {format.toUpperCase()}
            </a>
          ))}
        </div>
      </div>
      {people.length === 0 ? (
        <Empty icon="people" title="Nobody matches">
          Try a different search, or clear the filters.
        </Empty>
      ) : (
        <BulkTeamForm>
          <TableFrame label="People">
            <thead>
              <tr>
                <th scope="col" className="w-5">
                  <label className="-m-1 flex size-5.5 items-center justify-center">
                    <input
                      type="checkbox"
                      data-select-all=""
                      aria-label="Select everyone on this page"
                      className="size-2.5 accent-ink"
                    />
                  </label>
                </th>
                {COLUMNS.map(([label, sort, className]) => {
                  const current = sort !== null && sort === filter.sort;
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
                      className={className}
                    >
                      {sort ? (
                        <Link
                          href={link({ sort, dir: next })}
                          className={`inline-flex min-h-5.5 items-center gap-0.5 hover:text-ink ${current ? "text-ink" : ""}`}
                        >
                          {label}
                          {current && (
                            <Icon
                              name={filter.dir === "asc" ? "up" : "down"}
                              className="size-1.5"
                            />
                          )}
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
                <tr key={p.id} className="has-checked:bg-ink/6">
                  <td>
                    <label className="-m-1 flex size-5.5 items-center justify-center">
                      <input
                        type="checkbox"
                        name="userIds"
                        value={p.id}
                        aria-label={`Select ${p.name}`}
                        className="size-2.5 accent-ink"
                      />
                    </label>
                  </td>
                  <td>
                    <Link
                      href={`/admin/people/${p.id}`}
                      className="group flex min-h-5.5 items-center gap-1"
                    >
                      <Avatar name={p.name} team={p.teamSlug} />
                      <span className="min-w-0">
                        <span className="block font-medium break-words group-hover:underline">
                          {p.name}
                        </span>
                        <span className="tabular block text-muted">
                          {displayId(p)}
                        </span>
                        <span className="block text-muted sm:hidden">
                          {p.teamName ?? "No team"}
                        </span>
                        {p.deactivatedAt && <Badge>Deactivated</Badge>}
                        {p.deletionRequestedAt && (
                          <Badge tone="urgent">Deletion requested</Badge>
                        )}
                      </span>
                    </Link>
                  </td>
                  <td className="hidden sm:table-cell">
                    {p.teamSlug && p.teamName ? (
                      <TeamChip slug={p.teamSlug} name={p.teamName} />
                    ) : (
                      <span className="text-muted">No team</span>
                    )}
                  </td>
                  <td className="hidden lg:table-cell">
                    <span className="block whitespace-nowrap">{p.email}</span>
                    <span className="tabular whitespace-nowrap text-muted">
                      {p.phone}
                    </span>
                  </td>
                  <td className="tabular text-right">{p.attended}</td>
                  <td className="hidden whitespace-nowrap lg:table-cell">
                    <When date={p.createdAt} />
                  </td>
                  <td className="hidden whitespace-nowrap md:table-cell">
                    {p.lastActiveAt ? <When date={p.lastActiveAt} /> : "Never"}
                  </td>
                  <td className="hidden whitespace-nowrap md:table-cell">
                    {p.role === "participant" ? (
                      ROLE_NAMES[p.role]
                    ) : (
                      <Badge tone="strong">{ROLE_NAMES[p.role]}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableFrame>
        </BulkTeamForm>
      )}
      <Pager page={page} pages={pages} href={(n) => link({ page: String(n) })} />
    </section>
  );
}

export default function PeoplePage({ searchParams }: Props) {
  return (
    <>
      <PageHeader
        title="People"
        description="Find anyone, see their details and move them between teams."
      />
      <Suspense>
        <People searchParams={searchParams} />
      </Suspense>
    </>
  );
}

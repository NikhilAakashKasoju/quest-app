import { z } from "zod";
import { db } from "@/db";
import { audit } from "@/lib/audit";
import { toPdf } from "@/lib/export-pdf";
import {
  checkinsTable,
  ratingsTable,
  standingsTable,
  type Table,
  toCsv,
  toXlsx,
  usersTable,
} from "@/lib/exports";
import { parsePeopleFilter } from "@/lib/people";
import { requireAdmin } from "@/lib/session";

const FORMATS: Record<string, string[]> = {
  users: ["csv", "xlsx", "pdf"],
  checkins: ["csv", "xlsx"],
  ratings: ["csv", "xlsx", "pdf"],
  standings: ["csv", "xlsx", "pdf"],
  all: ["xlsx"],
};
const TYPES: Record<string, string> = {
  csv: "text/csv; charset=utf-8",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};
const recordFilter = z.object({
  team: z.string().max(30).catch("").default(""),
  event: z.uuid().or(z.literal("")).catch("").default(""),
});

export async function GET(
  request: Request,
  { params }: RouteContext<"/admin/exports/[kind]">,
) {
  const admin = await requireAdmin();
  const { kind } = await params;
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const format = query.format ?? "";
  if (!Object.hasOwn(FORMATS, kind) || !FORMATS[kind].includes(format)) {
    return new Response("Not found", { status: 404 });
  }
  const people = parsePeopleFilter(query);
  const records = recordFilter.parse(query);

  const build: Record<string, () => Promise<Table>> = {
    users: () => usersTable(people),
    checkins: () => checkinsTable(records),
    ratings: () => ratingsTable(records),
    standings: () => standingsTable(),
  };
  const tables: Table[] = [];
  for (const name of kind === "all" ? Object.keys(build) : [kind]) {
    tables.push(await build[name]());
  }
  const body =
    format === "csv"
      ? toCsv(tables[0])
      : format === "xlsx"
        ? await toXlsx(tables)
        : new Uint8Array(await toPdf(tables[0]));

  await audit(db, admin.id, "export", "export", kind, {
    format,
    rows: tables.reduce((n, t) => n + t.rows.length, 0),
    filters: kind === "users" ? people : records,
  });
  return new Response(body, {
    headers: {
      "Content-Type": TYPES[format],
      "Content-Disposition": `attachment; filename="quest-app-${kind}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

import { sql } from "drizzle-orm";
import { db } from "@/db";
import { displayId, listPeople, type PeopleFilter, ROLE_NAMES } from "./people";
import { queryTeamScores } from "./scores";
import { formatDateTime } from "./time";

export type Table = {
  name: string;
  columns: string[];
  rows: (string | number)[][];
};
export type RecordFilter = { team: string; event: string };

const when = (value: unknown) =>
  value ? formatDateTime(new Date(value as string), true) : "";
// Not starting with "+", which spreadsheets would read as a formula.
const phone = (value: string) => value.replace(/^\+91/, "(+91) ");

export async function usersTable(filter: PeopleFilter): Promise<Table> {
  const people = await listPeople(filter);
  return {
    name: "Users",
    columns: [
      "Name", "Team", "Phone", "Email", "Heartfulness ID", "Aadhaar (masked)",
      "Role", "Signed up", "Last active", "Events attended", "Status",
    ],
    rows: people.map((p) => [
      p.name,
      p.teamName ?? "",
      phone(p.phone),
      p.email,
      p.heartfulnessId ?? "",
      p.heartfulnessId ? "" : displayId(p),
      ROLE_NAMES[p.role],
      when(p.createdAt),
      when(p.lastActiveAt),
      p.attended,
      p.deactivatedAt ? "Deactivated" : "Active",
    ]),
  };
}

const recordWhere = (filter: RecordFilter) => sql`
  (${filter.team}::text = '' or t.slug = ${filter.team}::text)
  and (${filter.event}::text = '' or e.id::text = ${filter.event}::text)`;

export async function checkinsTable(filter: RecordFilter): Promise<Table> {
  const rows = await db.execute<Record<string, string | null>>(sql`
    select u.name as person, t.name as team, e.title, e.deleted_at,
      c.created_at, c.method
    from checkins c
    join events e on e.id = c.event_id
    join teams t on t.id = c.team_id
    left join users u on u.id = c.user_id
    where ${recordWhere(filter)}
    order by c.created_at
  `);
  return {
    name: "Check-ins",
    columns: ["User", "Team", "Event", "Event status", "Time", "Method"],
    rows: rows.map((r) => [
      r.person ?? "Deleted account",
      r.team ?? "",
      r.title ?? "",
      r.deleted_at ? "Deleted" : "",
      when(r.created_at),
      r.method ?? "",
    ]),
  };
}

export async function ratingsTable(filter: RecordFilter): Promise<Table> {
  const rows = await db.execute<Record<string, string | number | null>>(sql`
    select u.name as person, t.name as team, e.title, e.deleted_at,
      r.stars, r.comment, r.updated_at
    from ratings r
    join events e on e.id = r.event_id
    join users u on u.id = r.user_id
    left join checkins c on c.event_id = r.event_id and c.user_id = r.user_id
    left join teams t on t.id = c.team_id
    where ${recordWhere(filter)}
    order by r.updated_at
  `);
  return {
    name: "Ratings",
    columns: ["User", "Team", "Event", "Event status", "Rating", "Comment", "Time"],
    rows: rows.map((r) => [
      r.person ?? "",
      r.team ?? "",
      r.title ?? "",
      r.deleted_at ? "Deleted" : "",
      r.stars ?? "",
      r.comment ?? "",
      when(r.updated_at),
    ]),
  };
}

export async function standingsTable(): Promise<Table> {
  const scores = await queryTeamScores();
  return {
    name: "Standings",
    columns: ["Rank", "Team", "Size", "Events", "Check-ins", "Score"],
    rows: scores.map((s, i) => [
      i + 1,
      s.name,
      s.members,
      s.events,
      s.checkins,
      s.score === null ? "" : Math.round(s.score * 10) / 10,
    ]),
  };
}

/** Stops spreadsheets from running text that looks like a formula. */
const safe = (value: string | number) =>
  typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

export function toCsv(table: Table): string {
  const cell = (value: string | number) => {
    const text = String(safe(value));
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [table.columns, ...table.rows].map((r) => r.map(cell).join(","));
  // The mark at the start makes Excel read it as UTF-8.
  return `﻿${lines.join("\r\n")}\r\n`;
}

export async function toXlsx(
  tables: Table[],
): Promise<Uint8Array<ArrayBuffer>> {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  for (const table of tables) {
    const sheet = book.addWorksheet(table.name, {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.addRow(table.columns).font = { bold: true };
    sheet.addRows(table.rows);
    sheet.columns.forEach((column, i) => {
      column.width = Math.min(
        50,
        table.rows.reduce(
          (w, r) => Math.max(w, String(r[i]).length),
          table.columns[i].length,
        ) + 2,
      );
    });
  }
  return new Uint8Array((await book.xlsx.writeBuffer()) as ArrayBuffer);
}

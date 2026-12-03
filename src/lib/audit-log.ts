import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { TEAMS } from "./teams";

/** What the audit page can be narrowed to, by the start of the action. */
export const AUDIT_AREAS = {
  people: { label: "People and teams", actions: ["user.", "team.", "role."] },
  events: { label: "Events and check-ins", actions: ["event.", "checkin."] },
  alerts: { label: "Alerts", actions: ["alert."] },
  content: { label: "Content", actions: ["content."] },
  exports: { label: "Exports", actions: ["export"] },
} as const;
export type AuditArea = keyof typeof AUDIT_AREAS;

type Details = Record<string, unknown>;
type Row = {
  id: string;
  at: string;
  who: string | null;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Details | null;
  person: string | null;
  event: string | null;
};

const teamName = (slug: unknown) =>
  TEAMS.find((t) => t.slug === slug)?.name ?? "no team";
const text = (value: unknown) => (typeof value === "string" ? value : "");

function teamList(value: unknown) {
  return Array.isArray(value)
    ? new Intl.ListFormat("en").format(value.map(teamName))
    : "everyone";
}

/** The change as a sentence that follows the admin's name. */
function describe(row: Row): string {
  const d = row.details ?? {};
  const person = row.person ?? "a deleted account";
  const event = text(d.title) || row.event || "an event";
  switch (row.action) {
    case "team.change":
      if (row.actor_id && row.actor_id === row.target_id) {
        if (!d.to) return `left ${teamName(d.from)}`;
        if (!d.from) return `joined ${teamName(d.to)}`;
        return `switched from ${teamName(d.from)} to ${teamName(d.to)}`;
      }
      return `moved ${person} from ${teamName(d.from)} to ${teamName(d.to)}`;
    case "user.reset_sessions":
      return `signed ${person} out everywhere`;
    case "user.deactivate":
      return `deactivated ${person}`;
    case "user.reactivate":
      return `reactivated ${person}`;
    case "user.delete":
      return "deleted an account";
    case "role.make_admin":
      return `made ${person} an admin`;
    case "role.remove_admin":
      return `removed the admin role from ${person}`;
    case "event.create":
      return `created ${event}`;
    case "event.update":
      return `edited ${event}`;
    case "event.delete":
      return `deleted ${event}`;
    case "event.open_checkin":
      return `opened check-in for ${event}`;
    case "checkin.add":
      return `checked ${person} in to ${event} by hand`;
    case "checkin.remove":
      return `removed ${person} from ${event}`;
    case "alert.send":
      return `sent ${d.priority === "urgent" ? "an urgent alert" : "an alert"} to ${teamList(d.teams)}: ${text(d.title)}`;
    case "alert.remove":
      return `removed the alert sent to ${teamList(d.teams)}: ${text(d.title)}`;
    case "content.publish":
      return "published Safety & Protocols";
    case "content.connect_add":
      return "added a Connect link";
    case "content.connect_update":
      return "edited a Connect link";
    case "content.connect_order":
      return "reordered the Connect links";
    case "content.connect_remove":
      return "removed a Connect link";
    case "export":
      return `exported ${row.target_id === "all" ? "the full workbook" : row.target_id} as ${text(d.format).toUpperCase()}, ${Number(d.rows) || 0} rows`;
    default:
      return row.action;
  }
}

export async function listAudit(
  area: AuditArea | undefined,
  { limit, offset }: { limit: number; offset: number },
) {
  const where: SQL = area
    ? sql`where ${sql.join(
        AUDIT_AREAS[area].actions.map((a) => sql`l.action like ${`${a}%`}`),
        sql` or `,
      )}`
    : sql``;
  const rows = await db.execute<Row>(sql`
    select l.id, l.created_at as at, u.name as who, l.actor_id, l.action, l.target_type,
      l.target_id, l.details, p.name as person, e.title as event
    from audit_log l
    left join users u on u.id = l.actor_id
    left join users p on p.id::text =
      case when l.target_type = 'user' then l.target_id else l.details->>'userId' end
    left join events e on e.id::text =
      case when l.target_type = 'event' then l.target_id else l.details->>'eventId' end
    ${where}
    order by l.created_at desc, l.id
    limit ${limit} offset ${offset}
  `);
  return rows.map((row) => ({
    id: row.id,
    at: new Date(row.at),
    who: row.who ?? "Deleted account",
    text: describe(row),
    action: row.action,
    target: [row.target_type, row.target_id].filter(Boolean).join(" "),
    details: row.details ? JSON.stringify(row.details, null, 2) : null,
  }));
}

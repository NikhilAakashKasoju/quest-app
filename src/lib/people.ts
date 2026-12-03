import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";

const SORTS = {
  name: sql`lower(u.name)`,
  team: sql`t.name`,
  signup: sql`u.created_at`,
  attended: sql`attended`,
  active: sql`u.last_active_at`,
  role: sql`u.role`,
} as const;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const filterSchema = z.object({
  q: z.string().trim().max(100).catch("").default(""),
  team: z.string().max(30).catch("").default(""),
  attendance: z.enum(["", "none", "some"]).catch("").default(""),
  from: date.or(z.literal("")).catch("").default(""),
  to: date.or(z.literal("")).catch("").default(""),
  status: z
    .enum(["", "active", "deactivated", "deletion"])
    .catch("")
    .default(""),
  role: z
    .enum(["", "participant", "admin", "super_admin"])
    .catch("")
    .default(""),
  sort: z
    .enum(["name", "team", "signup", "attended", "active", "role"])
    .catch("name")
    .default("name"),
  dir: z.enum(["asc", "desc"]).catch("asc").default("asc"),
});
export type PeopleFilter = z.infer<typeof filterSchema>;

export const parsePeopleFilter = (
  params: Record<string, string | string[] | undefined>,
): PeopleFilter => filterSchema.parse(params);

export type Person = {
  id: string;
  name: string;
  phone: string;
  email: string;
  heartfulnessId: string | null;
  aadhaarLast4: string | null;
  role: "participant" | "admin" | "super_admin";
  teamSlug: string | null;
  teamName: string | null;
  attended: number;
  createdAt: Date;
  lastActiveAt: Date | null;
  deactivatedAt: Date | null;
  deletionRequestedAt: Date | null;
  total: number;
};

const toDate = (v: unknown) => (v ? new Date(v as string) : null);

export async function listPeople(
  filter: PeopleFilter,
  { limit = 10_000, offset = 0, id }: { limit?: number; offset?: number; id?: string } = {},
): Promise<Person[]> {
  const where: SQL[] = [];
  if (id) where.push(sql`u.id = ${id}`);
  if (filter.q) {
    const like = `%${filter.q.replace(/[\\%_]/g, "\\$&")}%`;
    where.push(
      sql`(u.name ilike ${like} or u.email ilike ${like} or u.phone like ${like} or u.heartfulness_id ilike ${like})`,
    );
  }
  if (filter.team === "none") where.push(sql`t.id is null`);
  else if (filter.team) where.push(sql`t.slug = ${filter.team}`);
  if (filter.from) {
    where.push(
      sql`u.created_at >= ${`${filter.from}T00:00:00+05:30`}::timestamptz`,
    );
  }
  if (filter.to) {
    where.push(
      sql`u.created_at < ${`${filter.to}T00:00:00+05:30`}::timestamptz + interval '1 day'`,
    );
  }
  if (filter.status === "active") where.push(sql`u.deactivated_at is null`);
  if (filter.status === "deactivated") {
    where.push(sql`u.deactivated_at is not null`);
  }
  if (filter.status === "deletion") {
    where.push(sql`u.deletion_requested_at is not null`);
  }
  if (filter.role) where.push(sql`u.role = ${filter.role}::user_role`);
  if (filter.attendance === "none") where.push(sql`coalesce(c.n, 0) = 0`);
  if (filter.attendance === "some") where.push(sql`coalesce(c.n, 0) > 0`);

  const rows = await db.execute<Record<string, unknown>>(sql`
    select u.id, u.name, u.phone, u.email, u.heartfulness_id, u.aadhaar_last4,
      u.role, t.slug as team_slug, t.name as team_name,
      coalesce(c.n, 0) as attended, u.created_at, u.last_active_at,
      u.deactivated_at, u.deletion_requested_at, count(*) over ()::int as total
    from users u
    left join team_memberships tm on tm.user_id = u.id
    left join teams t on t.id = tm.team_id
    left join (
      select k.user_id, count(*)::int as n
      from checkins k join events e on e.id = k.event_id and e.deleted_at is null
      group by k.user_id
    ) c on c.user_id = u.id
    ${where.length ? sql`where ${sql.join(where, sql` and `)}` : sql``}
    order by ${SORTS[filter.sort]} ${filter.dir === "desc" ? sql`desc nulls last` : sql`asc nulls last`}, u.id
    limit ${limit} offset ${offset}
  `);
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    phone: r.phone as string,
    email: r.email as string,
    heartfulnessId: r.heartfulness_id as string | null,
    aadhaarLast4: r.aadhaar_last4 as string | null,
    role: r.role as Person["role"],
    teamSlug: r.team_slug as string | null,
    teamName: r.team_name as string | null,
    attended: r.attended as number,
    createdAt: new Date(r.created_at as string),
    lastActiveAt: toDate(r.last_active_at),
    deactivatedAt: toDate(r.deactivated_at),
    deletionRequestedAt: toDate(r.deletion_requested_at),
    total: r.total as number,
  }));
}

export const displayId = (p: {
  heartfulnessId: string | null;
  aadhaarLast4: string | null;
}) => p.heartfulnessId ?? `XXXX XXXX ${p.aadhaarLast4}`;

export const ROLE_NAMES = {
  participant: "Participant",
  admin: "Admin",
  super_admin: "Super admin",
} as const;

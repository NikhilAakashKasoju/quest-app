import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Row Level Security is enabled on every table with no policies, so Supabase's
// public API keys can read nothing. The app connects as the table owner.

const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const userRole = pgEnum("user_role", [
  "participant",
  "admin",
  "super_admin",
]);
export const checkinMethod = pgEnum("checkin_method", ["code", "qr", "manual"]);
export const alertPriority = pgEnum("alert_priority", ["normal", "urgent"]);

export const users = pgTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    /** E.164, e.g. +919876543210 */
    phone: text("phone").notNull(),
    /** Stored lowercase */
    email: text("email").notNull().unique(),
    /** Stored uppercase */
    heartfulnessId: text("heartfulness_id").unique(),
    /** HMAC-SHA256 with ID_HASH_SECRET; the full number is never stored */
    aadhaarHash: text("aadhaar_hash").unique(),
    aadhaarLast4: text("aadhaar_last4"),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("participant"),
    /** Null only for the seeded super admin, who has not seen the form */
    consentAt: ts("consent_at"),
    /** Set once the team reveal has been seen */
    teamRevealedAt: ts("team_revealed_at"),
    deactivatedAt: ts("deactivated_at"),
    /** Set when the user asks for their account to be deleted */
    deletionRequestedAt: ts("deletion_requested_at"),
    createdAt: createdAt(),
    lastActiveAt: ts("last_active_at"),
  },
  (t) => [
    index("users_phone_idx").on(t.phone),
    index("users_role_idx").on(t.role),
    index("users_last_active_at_idx").on(t.lastActiveAt),
    index("users_created_at_idx").on(t.createdAt),
    check("users_email_lowercase", sql`${t.email} = lower(${t.email})`),
    check(
      "users_has_identifier",
      sql`${t.heartfulnessId} is not null or ${t.aadhaarHash} is not null`,
    ),
    check(
      "users_aadhaar_pair",
      sql`(${t.aadhaarHash} is null) = (${t.aadhaarLast4} is null)`,
    ),
    check(
      "users_aadhaar_last4_format",
      sql`${t.aadhaarLast4} ~ '^[0-9]{4}$'`,
    ),
  ],
).enableRLS();

export const teams = pgTable("teams", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  color: text("color").notNull(),
  emblem: text("emblem").notNull(),
  motto: text("motto").notNull(),
}).enableRLS();

/** One row per user: a person is in at most one team. */
export const teamMemberships = pgTable(
  "team_memberships",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    /** Null means assigned by the system */
    assignedBy: uuid("assigned_by").references(() => users.id, {
      onDelete: "set null",
    }),
    assignedAt: ts("assigned_at").notNull().defaultNow(),
  },
  (t) => [index("team_memberships_team_id_idx").on(t.teamId)],
).enableRLS();

export const events = pgTable(
  "events",
  {
    id: id(),
    title: text("title").notNull(),
    description: text("description"),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at").notNull(),
    venue: text("venue").notNull(),
    coverUrl: text("cover_url"),
    facilitator: text("facilitator"),
    code: text("code").notNull().unique(),
    checkinOpensAt: ts("checkin_opens_at").notNull(),
    checkinClosesAt: ts("checkin_closes_at").notNull(),
    weight: numeric("weight", { precision: 5, scale: 2, mode: "number" })
      .notNull()
      .default(1),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    /** Soft delete, so past check-ins stay in exports */
    deletedAt: ts("deleted_at"),
  },
  (t) => [
    index("events_starts_at_idx").on(t.startsAt),
    index("events_checkin_closes_at_idx").on(t.checkinClosesAt),
    check("events_ends_after_start", sql`${t.endsAt} > ${t.startsAt}`),
    check(
      "events_checkin_window",
      sql`${t.checkinClosesAt} > ${t.checkinOpensAt} and ${t.checkinClosesAt} <= ${t.checkinOpensAt} + interval '30 minutes'`,
    ),
    check("events_weight_positive", sql`${t.weight} > 0`),
    check(
      "events_code_format",
      sql`${t.code} ~ '^[A-HJKMNP-Z2-9]{6}$'`,
    ),
  ],
).enableRLS();

export const eventTeams = pgTable(
  "event_teams",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    /** Filled when the check-in window closes */
    teamSizeSnapshot: integer("team_size_snapshot"),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.teamId] }),
    index("event_teams_team_id_idx").on(t.teamId),
  ],
).enableRLS();

export const checkins = pgTable(
  "checkins",
  {
    id: id(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    /** Null after account deletion: the check-in stays as an anonymous count */
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    method: checkinMethod("method").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("checkins_event_user_unique").on(t.eventId, t.userId),
    index("checkins_user_id_idx").on(t.userId),
    index("checkins_team_event_idx").on(t.teamId, t.eventId),
    index("checkins_created_at_idx").on(t.createdAt),
  ],
).enableRLS();

export const ratings = pgTable(
  "ratings",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stars: smallint("stars").notNull(),
    comment: text("comment"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.userId] }),
    index("ratings_user_id_idx").on(t.userId),
    check("ratings_stars_range", sql`${t.stars} between 1 and 5`),
    check("ratings_comment_length", sql`char_length(${t.comment}) <= 500`),
  ],
).enableRLS();

export const alerts = pgTable(
  "alerts",
  {
    id: id(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    priority: alertPriority("priority").notNull().default("normal"),
    /** Null means all teams */
    audienceTeamIds: uuid("audience_team_ids").array(),
    sentBy: uuid("sent_by").references(() => users.id, {
      onDelete: "set null",
    }),
    sentAt: ts("sent_at").notNull().defaultNow(),
  },
  (t) => [
    index("alerts_sent_at_idx").on(t.sentAt),
    check("alerts_body_length", sql`char_length(${t.body}) <= 280`),
  ],
).enableRLS();

export const alertReads = pgTable(
  "alert_reads",
  {
    alertId: uuid("alert_id")
      .notNull()
      .references(() => alerts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** First shown to the user */
    readAt: ts("read_at").notNull().defaultNow(),
    /** Banner closed by the user */
    dismissedAt: ts("dismissed_at"),
  },
  (t) => [
    primaryKey({ columns: [t.alertId, t.userId] }),
    index("alert_reads_user_id_idx").on(t.userId),
  ],
).enableRLS();

export const content = pgTable("content", {
  /** "safety" or "connect" */
  key: text("key").primaryKey(),
  body: jsonb("body").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: updatedAt(),
}).enableRLS();

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Hash of the cookie token; the token itself is never stored */
    tokenHash: text("token_hash").notNull().unique(),
    userAgent: text("user_agent"),
    expiresAt: ts("expires_at").notNull(),
    lastUsedAt: ts("last_used_at").notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [
    index("sessions_user_id_idx").on(t.userId),
    index("sessions_expires_at_idx").on(t.expiresAt),
  ],
).enableRLS();

export const passwordResets = pgTable(
  "password_resets",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: ts("expires_at").notNull(),
    usedAt: ts("used_at"),
    createdAt: createdAt(),
  },
  (t) => [index("password_resets_user_id_idx").on(t.userId)],
).enableRLS();

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("push_subscriptions_user_id_idx").on(t.userId)],
).enableRLS();

export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    /** Null means the system, or a since-deleted account */
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    details: jsonb("details"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_log_created_at_idx").on(t.createdAt),
    index("audit_log_actor_id_idx").on(t.actorId),
    index("audit_log_target_idx").on(t.targetType, t.targetId),
  ],
).enableRLS();

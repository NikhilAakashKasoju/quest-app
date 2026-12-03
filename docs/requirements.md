# Quest App — Requirements & Claude Project Brief

As of Dec 3, 2026 · Owner: Nikhil

## How to use this doc

This doc lives at `docs/requirements.md` and the root `CLAUDE.md` points to it, so Claude Code reads it every session. It is the single source of truth: if a later request conflicts with it, Claude should point out the conflict before building.

**Role for Claude in this project:** senior full-stack engineer and product designer building a mobile-first Next.js web app (installable as a PWA on iOS and Android) on Vercel with a Postgres backend.

**Working rules for Claude:**

1. Always name the exact file to edit with its full path (e.g. `src/app/(user)/home/page.tsx`).
2. Build in the phases listed at the end of this doc. Do not start a phase until the previous one's acceptance criteria pass.
3. Use TypeScript strict mode, the App Router, Server Actions or Route Handlers, and Zod validation on every input.
4. Never store passwords or Aadhaar numbers in plain text. Never email a password; send a reset link.
5. Every admin action that changes data (team change, event edit, alert) is written to an audit log.
6. Design must follow the Design direction section: symmetric, calm, six-team hexagon system. No new colors outside the defined tokens.
7. When something in this doc is ambiguous, ask one short question rather than guessing. Open questions are listed at the end.
8. Prefer small, reviewable changes. Show the full file when a file is new; show only the changed part with context when editing.

## Product overview

A mobile-first web app that sorts participants into six balanced teams, rewards attendance at sessions with points, and gives admins full live control of people, events, alerts and data.

- **Who uses it:** participants (on their phones, iOS and Android, through the browser or installed to the home screen) and admins (phone or laptop).
- **Scale:** 500–600 people using it at the same time, peaking at the end of each session when everyone enters the code within a few minutes.
- **Core loop:** sign up → get assigned a team → attend a session → enter the event code or scan the QR → rate and comment → team points update.
- **Not in scope for v1:** native App Store / Play Store apps, chat between users, payments, languages other than English.

## Roles and permissions

There are three roles; the admin can also belong to a team and use the app as a participant.

| Capability | Participant | Admin | Super admin |
| --- | --- | --- | --- |
| Sign up, log in, reset password | Yes | Yes | Yes |
| See own team dashboard, events, safety and protocols | Yes | Yes | Yes |
| Enter event code / scan QR, rate and comment | Yes | Yes (if in a team) | Yes (if in a team) |
| View any team's dashboard ("view as team") | No | Yes | Yes |
| Create, edit, delete events and see their codes | No | Yes | Yes |
| Move a person to another team | No | Yes | Yes |
| Send alerts to everyone or to one team | No | Yes | Yes |
| See all user data, ratings, comments; export CSV / XLSX / PDF | No | Yes | Yes |
| Edit social links, QR codes, safety and protocols content | No | Yes | Yes |
| Add or remove admins, view audit log | No | No | Yes |

There is no fixed number of admins. Admins are not created through public sign-up: the first super admin is seeded in the database, and a super admin can turn any registered user into an admin (or back) from the People table.

## Sign-up, login and password reset

People sign up once with their Heartfulness ID (or Aadhaar if they have no Heartfulness ID), phone, email and a password, then stay signed in on that device until they log out.

**Sign-up form (first visit)**

1. Full name
2. Heartfulness ID — with a link "I don't have a Heartfulness ID" that swaps the field to Aadhaar number (12 digits, Verhoeff checksum validated)
3. Phone number (10 digits, +91 default)
4. Email address — used only for password reset and important notices
5. Password (min 8 characters, strength meter)
6. Retype password (must match)
7. Consent checkbox: what data is collected and why (required under the DPDP Act)

On submit: account is created, the person is assigned a team (next section), and a team reveal animation plays before the home screen.

**Login (returning user or new device)**

- Fields: Heartfulness ID (or Aadhaar number, for people who signed up without a Heartfulness ID) + phone number + password. All three must match the account.
- Email, retype password and consent are asked only once, at sign-up, not at every login.
- "Keep me signed in" is on by default: a secure, httpOnly session cookie valid for 90 days, refreshed on use. This is the "one-time login".
- Logout is available from the profile menu and ends that device's session only.
- 5 wrong attempts in 15 minutes locks that account for 15 minutes.

**Forgot password**

1. User taps "Forgot password" and types the email they gave at sign-up.
2. The app always shows the same message ("If that email is registered, we've sent a link") so nobody can probe which emails exist.
3. A single-use reset link valid for 30 minutes is emailed. The user sets a new password; all other sessions are signed out.
4. **The old password is never emailed.** Passwords are stored only as Argon2id or bcrypt hashes, so the app cannot read them back.

**Handling Heartfulness ID and Aadhaar numbers (important)**

UIDAI rules say that any organization storing full Aadhaar numbers must keep them in a separate encrypted "Aadhaar Data Vault" with keys in a hardware security module (UIDAI circular: https://www.uidai.gov.in/images/54Circular_for_Reference_Key.pdf ; ADV FAQs, Nov 2025: https://www.uidai.gov.in/images/FAQs_Aadhaar_Data_Vault_03112025_v10.pdf). That is far too heavy for this app, so:

- Store only a keyed hash (HMAC-SHA256 with a server secret, `ID_HASH_SECRET`) of the Aadhaar number for login lookup and duplicate checks, plus the last 4 digits for display ("XXXX XXXX 1234").
- Never show or export full Aadhaar numbers, including to admins.
- Heartfulness IDs are not government IDs, so they are stored normally (unique column) and admins can see them in full.
- Confirm this approach with whoever is legally responsible for the event; this doc is not legal advice.

## Team assignment

Every new user joins whichever team currently has the fewest members, with ties broken at random, so no team is ever more than one person larger than another.

**Algorithm ("balanced random")**

1. Inside one database transaction, lock the teams table (`SELECT … FOR UPDATE`) so 50 people signing up in the same second can't all land in the same team.
2. Count active members per team.
3. Pick the team(s) with the lowest count; if several tie, choose one at random.
4. Insert the membership and commit.

Pure random would drift (with 600 people, teams could differ by 20+). This method keeps the spread at 0–1 while still feeling random to the user.

**Admin override:** an admin can move anyone to another team from the user table. Moved users keep their own attendance history; the change is recorded in the audit log, and the balancing algorithm keeps filling the smallest team from then on.

**The six teams**

| Team | Color | Hex (light) | Emblem idea | Meaning |
| --- | --- | --- | --- | --- |
| The Bold | Crimson | #C8102E | Lion mark | Strength, conviction |
| The Brave | Royal blue | #1F4FD8 | Shield | Steady courage |
| The Fearless | Gold | #D99A00 | Flame crown | Confidence, glory |
| The Unbound | Violet | #7B3FE4 | Open wings | Freedom, imagination |
| The Trailblazers | Ember orange | #F2561D | Comet | Energy, firsts |
| The Pathfinders | Emerald teal | #0E9F8A | Compass | Direction, discovery |

Color is never the only signal: every team also has its emblem and name, so the app works for color-blind users. Each color gets a tint (10%) for backgrounds and a dark-mode variant; text on team colors must meet WCAG AA contrast.

## Events, codes and check-in

An admin creates an event, assigns it to one or more teams, and instantly gets a permanent unique code and QR that participants use at the end of the session.

**Creating an event (admin)**

- Fields: title, description, date, start and end time, venue, cover image (optional), assigned teams (multi-select with "All teams" shortcut), facilitator name, check-in window (opens at the event's end time by default, or when the admin taps "Open check-in"; closes automatically after 30 minutes at most).
- On save, the server generates a 6-character code from an unambiguous alphabet (no 0/O, 1/I/L), e.g. `K7PX4M`, guaranteed unique across all events.
- The admin dashboard shows the code in large type, a downloadable QR (PNG and printable PDF), and a "present full screen" mode for projecting at the venue.
- Codes stay visible on the event forever, even after the event ends. Admins can edit or delete events; deleting asks for confirmation and keeps past check-ins in exports.

**Checking in (participant)**

1. At the end of the session the admin shows the code or QR.
2. The participant either types the code on the home screen's "Enter code" button, or scans the QR (with the in-app scanner or the phone camera; the QR opens `https://<domain>/checkin?code=K7PX4M`).
3. The server checks: code exists, window is open, the user's team is assigned to this event, and the user hasn't already checked in.
4. On success: a celebratory confirmation in the team color, then the rating and comment sheet (next sections).
5. Clear error messages for each failure: wrong code, window closed, "this event is for The Brave and The Bold", already checked in.

**Guardrails**

- One check-in per person per event, enforced by a unique database constraint.
- Max 10 code attempts per user per minute to stop guessing.
- Admin can manually add or remove a check-in (e.g. phone died), recorded in the audit log.
- Code sharing is handled in person by the organisers; no technical anti-cheating measures in v1 beyond the 30-minute window.

## Points and normalization

A team's score out of 100 is the share of possible attendances its members actually achieved, so a team of 90 and a team of 110 compete on equal terms.

Team score(T) = 100 × (sum over events e in E_T of checkins(T, e)) / (sum over events e in E_T of members(T, e))

- E_T = events assigned to team T whose check-in window has closed (open events don't count yet, so scores don't dip mid-event).
- checkins(T, e) = members of T who checked in to event e.
- members(T, e) = size of team T when event e's window closed (snapshotted in event_teams.team_size_snapshot, so people joining later don't punish past results).

**Worked example:** The Bold has 100 members and had 3 events with 80, 70 and 90 check-ins: 240 / 300 = **80.0**. The Brave has 95 members and 3 events with 76, 66 and 86: 228 / 285 = **80.0**. Equal effort, equal score, despite different sizes.

**Display rules**

- Show one decimal (e.g. 78.4). Leaderboard ranks teams by score; ties are broken by total check-ins.
- The leaderboard is visible to participants at all times.
- Each user also sees their personal record: events attended / events assigned to their team.
- Optional per-event weight (default 1) so a major session can count double; if used, both sums are multiplied by the weight.
- Scores are computed from the database on demand (or a cached view refreshed every 30 seconds), never stored as a running total, so admin corrections fix the score automatically.

## Ratings and comments

Right after a successful check-in, the user is asked to rate the event 1–5 and optionally leave a comment, stored against that user and event.

- Rating: 5 large tappable stars (or emoji scale), required to submit; comment: optional, max 500 characters.
- "Skip for now" is allowed; the event then shows a "Rate this" badge in the user's history for 24 hours.
- Points are awarded at check-in, not at rating, so skipping never costs the team.
- One rating per user per event; editable for 24 hours.
- Admin sees per event: average rating, rating distribution, and all comments with user name and team, filterable and exportable.

## Participant app screens

After sign-up, the participant app has five tabs in a bottom bar (Home, Events, Safety, Connect, Profile), all themed in the user's team color.

| Screen | What it shows |
| --- | --- |
| Welcome / Sign-up / Login | Brand intro, sign-up form, login form, forgot-password flow |
| Team reveal (once) | Animated reveal of the assigned team: emblem, name, color, a one-line team motto |
| Home | Team banner and score out of 100, leaderboard of all six teams, big "Enter code / Scan QR" button, next upcoming event, latest alert |
| Events | Upcoming and past events for the user's team; each card shows title, time, venue, check-in status (attended / missed / open now) |
| Safety & Protocols | Admin-written content in sections (e.g. emergency contacts, venue rules, code of conduct) with a "Last updated" date; readable offline once loaded |
| Connect | Instagram handle link, WhatsApp group/channel links, and any QR codes the admin uploads, as tappable cards |
| Profile | Name, team, masked ID, personal attendance record, notification settings, logout |

Alerts appear as a banner at the top of every screen until dismissed, plus a bell icon with history.

## Admin dashboard

The admin dashboard gives live counts, full control of events, people and content, and one-click exports. It works on laptop and phone.

**Overview (home)**

- Live tiles: total registered users, active in the last 15 minutes, users per team, events today, check-ins today.
- Team standings: the six normalized scores side by side, with team size and total check-ins.
- Recent activity feed: sign-ups, check-ins, team moves, alerts sent.

**People**

- Searchable, sortable table: name, team, phone, email, Heartfulness ID (or masked Aadhaar), sign-up date, events attended, last active, role.
- Filters by team, attendance, sign-up date. Row actions: view profile, change team, reset sessions, deactivate; super admin only: make admin / remove admin.
- Bulk change team for selected users (with confirmation).

**Events**

- List of all events with assigned teams, code (always visible, copy button), QR download, check-in count vs team size, average rating.
- Create / edit / delete event; open the full-screen code display; "Open check-in" button.
- Event detail: attendee list, ratings, comments, manual check-in add/remove.

**Teams**

- One card per team: color, emblem, members, score, attendance trend.
- "View as this team" opens the participant view for that team, so the admin sees exactly what its members see. An admin can also join any team as a participant, switch, or leave it at any time. They are in one team at a time; past check-ins stay with the team they were made for.

**Content**

- Safety & Protocols editor (rich text with headings, lists, links), with publish and "last updated".
- Connect links: Instagram handle, WhatsApp links, uploaded QR images, each with a label and order.

**Alerts** — see the Alerts section.

**Exports**

| Export | Formats | Contents |
| --- | --- | --- |
| Users | CSV, XLSX, PDF | All user fields (Aadhaar masked), team, attendance count |
| Check-ins | CSV, XLSX | User, team, event, timestamp, method (code / QR / manual) |
| Ratings & comments | CSV, XLSX, PDF | User, team, event, rating, comment, timestamp |
| Team standings | CSV, XLSX, PDF | Team, size, events, check-ins, normalized score |
| Full workbook | XLSX | All of the above as separate sheets |

Exports respect the current filters and are logged in the audit log (who exported what, when).

## Alerts

Admins can send an alert to everyone or to selected teams; it appears instantly in the app and, where allowed, as a phone notification.

- **Compose:** title, message (max 280 characters), audience (all teams or chosen teams), priority (normal / urgent). Urgent alerts use a red banner and stay pinned until the user taps "Got it".
- **In-app delivery (works for everyone):** live via Supabase Realtime to anyone with the app open; everyone else sees it the next time they open the app.
- **Push notifications (bonus):** Web Push to users who allow notifications. On iPhone this only works when the user has added the app to their home screen (iOS 16.4+), so onboarding should include a short "Add to Home Screen" prompt. Android Chrome supports it directly.
- **Admin view:** alert history with sent time, audience, and how many users have seen it.
- **Remove:** an admin can remove one alert, several, or all (optionally only those sent to everyone or to one team). They disappear from every app; the audit log keeps what they said. A notification already on a phone stays there.
- Do not promise SMS or WhatsApp delivery in v1; it needs a paid provider and template approval.

## Tech stack and architecture

Next.js on Vercel with **Supabase** as the backend, because it bundles Postgres, realtime channels (for alerts and live scores) and file storage (for QR codes and images) in one service.

Architecture: participants' phones (PWA) and the admin dashboard only ever talk to the Next.js app on Vercel (Server Actions + API routes, session auth, Zod validation, rate limits, exports). The app reads and writes Supabase Postgres over the pooled connection, stores files in Supabase Storage, sends reset emails through Resend, and open apps subscribe to Supabase Realtime for alerts and score updates.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router), TypeScript, Tailwind CSS | One codebase for participant app and admin dashboard |
| Installable app | PWA (manifest + service worker) | Home-screen icon, full-screen, offline Safety page, web push |
| Database | Supabase Postgres via the pooled connection string | Handles many short serverless connections |
| ORM | Drizzle ORM + migrations | Typed queries, simple SQL for transactions and locks |
| Auth | Custom session auth | Login is by Heartfulness ID/Aadhaar + phone, not email, so standard email auth doesn't fit |
| Realtime | Supabase Realtime | Alerts and leaderboard push to open apps |
| Storage | Supabase Storage | Event covers, admin-uploaded QR images |
| Email | Resend | Password reset links |
| Rate limiting | Upstash Redis | Login and code-entry limits across serverless instances |
| QR | `qrcode` (generate), `@zxing/browser` or `html5-qrcode` (scan) | Works in iOS Safari and Android Chrome |
| Exports | `exceljs` (XLSX), CSV writer, `@react-pdf/renderer` (PDF) | Generated server-side on demand |
| Hosting | Vercel (Pro plan for production) | Hobby is for non-commercial use; Pro gives longer function timeouts for exports |

**Data model (main tables)**

| Table | Key columns |
| --- | --- |
| users | id, name, phone, email, heartfulness_id (unique, nullable), aadhaar_hash (unique, nullable), aadhaar_last4, password_hash, role, consent_at, created_at, last_active_at |
| teams | id, slug, name, color, emblem, motto |
| team_memberships | user_id, team_id, assigned_by (system / admin id), assigned_at |
| events | id, title, description, starts_at, ends_at, venue, cover_url, facilitator, code (unique), checkin_opens_at, checkin_closes_at, weight, created_by |
| event_teams | event_id, team_id, team_size_snapshot |
| checkins | id, event_id, user_id, team_id, method (code / qr / manual), created_at — unique (event_id, user_id) |
| ratings | event_id, user_id, stars (1–5), comment, created_at, updated_at |
| alerts | id, title, body, priority, audience_team_ids, sent_by, sent_at |
| alert_reads | alert_id, user_id, read_at |
| content | key (safety, connect), body JSON, updated_by, updated_at |
| sessions, password_resets, push_subscriptions, audit_log | standard columns |

## Performance, security and privacy

The app must handle 600 people entering a code within the same 2–3 minutes without slowing down, and must protect personal data by default.

**Performance**

- Check-in request under 500 ms at p95 with 600 concurrent users; home screen interactive in under 2.5 s on a mid-range Android over 4G.
- Use the pooled database connection in serverless functions; keep check-in to one transaction with indexed lookups (code, event_id + user_id).
- Leaderboard served from a cached query refreshed every 30 seconds, plus a realtime nudge after check-ins.
- Load-test the check-in endpoint with 600 virtual users (e.g. k6) before the first live event.

**Security**

- Passwords hashed with Argon2id (or bcrypt cost 12); Aadhaar numbers stored only as keyed hashes + last 4 digits.
- httpOnly, Secure, SameSite=Lax session cookies; CSRF protection on mutations; all inputs validated with Zod.
- Every admin route checks the role on the server, never only in the UI. Database Row Level Security enabled as a second layer.
- Rate limits on login, password reset and code entry. Audit log for all admin changes and exports.
- Secrets only in environment variables; nothing sensitive in URLs or client bundles.

**Privacy (DPDP Act 2023)**

- Collect only what is needed; show a clear notice at sign-up and record consent with a timestamp.
- Let users see their data on the Profile screen and request deletion; admins can delete an account (check-ins stay as anonymous counts so scores don't change).
- Personal data is kept while it is in use and erased when it is no longer used. There is no automatic deletion; the organisers decide when.

**Accessibility and devices**

- Works on iOS Safari 16+, Android Chrome (last 2 years), and desktop browsers for admins.
- WCAG 2.1 AA: contrast, tap targets of 44 px or more, screen-reader labels, respects reduced-motion settings.

## Design direction

The concept is **"Six Facets, One Whole"**: six teams are six faces of one hexagon, which gives the whole app a built-in, perfectly symmetric visual system that feels calm, not chaotic. The work will be reviewed by directors and creative artists, so it must feel crafted and original.

**The hexagon as the system**

- The logo is a hexagon split into six facets, each in a team color, next to the "Quest App" wordmark. Every user sees the whole and knows their place in it.
- **Home leaderboard = the Hexagon:** instead of a bar list, the six team scores sit around a central hexagon; each facet fills from the center outward in proportion to its score out of 100. The user's own facet is slightly enlarged and glows softly. Readable at a glance, and different from any standard leaderboard.
- **Team reveal:** after sign-up the hexagon rotates slowly, facets light up one by one, and it settles with the user's facet lifting out to fill the screen with their emblem and team name. About 3 seconds, skippable, reduced-motion fallback.
- **Check-in success:** the user's facet pulses and a thin ring of light travels around the hexagon edge, showing the team score ticking up.

**Calm and symmetry rules**

- Centered, mirrored layouts on every participant screen; one primary action per screen.
- Generous whitespace on an 8 px grid; max two type sizes per card.
- Neutral base so team colors carry meaning: warm ivory (#F7F5F0) in light mode, deep ink (#12141C) in dark mode. Team color appears as the header band, accents and the user's facet, never as full-screen saturated backgrounds.
- Motion is slow and soft (200–400 ms, ease-out), never bouncy or noisy. No more than one animation running at a time. Exception, decided by the owner: on Home the hexagon plays every time it is opened, filled or not, the six scores arrive with it, and the team logos move continuously. Profile has a setting to turn these off, and reduced-motion settings do too.

**Typography and detail**

- Display: Fraunces for team names and scores.
- Body: Inter. Numbers in tabular figures so scores don't jitter.
- Each team emblem drawn as a simple original line icon in the same stroke weight, sitting inside a hexagon badge.
- Subtle texture: a faint hexagon pattern behind headers at 3–4% opacity.

**Admin dashboard style**

- Same tokens, denser layout: left sidebar, data tables, team color chips, the Hexagon as the overview hero.

## Decisions (3 Dec 2026)

| Topic | Decision |
| --- | --- |
| App name | Quest App (folder / repo / Vercel project: quest-app) |
| ID | Heartfulness ID; Aadhaar only for people without one |
| Login | Heartfulness ID or Aadhaar + phone number + password |
| Events | One event can be assigned to several teams |
| Check-in window | 30 minutes maximum |
| Code sharing | Handled in person; no extra tech measures |
| Leaderboard | Visible to participants at all times |
| Admins | No fixed number; super admin can make any user an admin |
| Language | English only |
| Heartfulness ID format | 4–20 letters or digits; no pre-loaded list |
| Phone | Typed, no OTP |
| Email | Unique: one account per email |
| Database region | Tokyo (ap-northeast-1) |
| Admin-made reset links | No; password reset is by email only |
| Deleted events | Stop counting towards scores; past check-ins stay in exports |
| Event times | Entered and shown in India time (IST) |
| Data retention | Kept while in use, erased when no longer used; no scheduled deletion |
| Hosting | Vercel, free quest-app.vercel.app address for now (if available); custom domain later |

## Open questions

- [x] Heartfulness ID format: 4–20 letters or digits.
- [x] Pre-loaded ID list: no, anyone can sign up with any ID.
- [x] Phone OTP: no, the number is just typed.
- [x] Shared emails: no, one account per email address.

## Build phases

1. **Foundation:** project setup, database schema, seeded teams and super admin, design tokens, PWA shell.
2. **Accounts:** sign-up, balanced team assignment, team reveal, login, persistent sessions, forgot password.
3. **Events and points:** admin event creation with code and QR, check-in by code and scan, normalized scores, leaderboard Hexagon, ratings and comments.
4. **Admin control:** overview tiles, people table, team changes, admin promotion, view-as-team, content editor (Safety, Connect), alerts with realtime and push, exports.
5. **Hardening:** load test at 600 users, security review, accessibility pass, audit log review, real-device testing on iPhone and Android.

## Design decisions

- **Resonance:** each facet is ten rings of light and one ring is 10 points. The mockups are in Claude Design ("Quest App design").
- The reveal's turn (1.5 s) and the check-in light (1.2 s) are longer than 200–400 ms, and some steps overlap. Pending the directors' view.
- Appearance (System, Light, Dark) can be chosen in Profile and is kept on that device.

## Acceptance criteria (v1 is done when)

- [ ] 600 test sign-ups leave every team within 1 member of the others.
- [ ] 600 simulated check-ins in 3 minutes succeed with p95 under 500 ms and zero duplicates.
- [ ] Team scores match a hand calculation from the exported check-in sheet.
- [ ] An alert reaches every open app within 3 seconds.
- [ ] Password reset works end to end, and no password or full Aadhaar number appears in any log, export or screen.
- [ ] Users stay signed in after closing and reopening the app for 90 days unless they log out.
- [ ] Exports open correctly in Excel, Google Sheets and a PDF viewer.
- [ ] Directors and creative team sign off on the design mockups. (Built from the current mockups; revisit if the team asks for changes.)

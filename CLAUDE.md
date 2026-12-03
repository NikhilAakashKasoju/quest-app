# Quest App — team points web app

## Source of truth
Read docs/requirements.md before every task. If a request conflicts with it, say so before coding.

## Stack
- Next.js App Router, TypeScript strict, Tailwind CSS, src/ directory
- Supabase (Postgres via pooled connection, Realtime, Storage)
- Drizzle ORM + drizzle-kit migrations (postgres.js driver with prepare: false for the transaction pooler)
- Custom session auth (login = Heartfulness ID or Aadhaar + phone + password)
- Zod for all input validation
- Hosted on Vercel; installable PWA
- Display name everywhere: "Quest App"

## Rules
- Always state the full file path for every file you create or edit.
- Build in the phases from docs/requirements.md. Finish one phase's acceptance criteria before starting the next.
- Never store passwords or full Aadhaar numbers in plain text. Never email passwords.
- Every admin mutation checks the role on the server and writes to audit_log.
- Use only the design tokens defined in src/styles/tokens.css (team colors, ivory/ink base).
- Never commit .env files or print secrets.
- After finishing a task: run `npm run lint` and `npm run build`, fix errors, then summarize what changed.
- When requirements are unclear, ask one question instead of guessing.
- Commit after each working step with a clear message.

## Commands
- Dev server: npm run dev
- Lint: npm run lint
- Build: npm run build
- DB migrations: npm run db:generate, npm run db:migrate
- Seed: npm run db:seed

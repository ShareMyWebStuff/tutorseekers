# TutorSeekers

A website connecting parents and guardians with tutors. The build plan, progress
and decisions are in `PLAN.md`. Things only Dave can do are in `TODO-DAVE.md`.

## Commands

| Command                                   | What it does                                |
| ----------------------------------------- | ------------------------------------------- |
| `npm run dev`                             | Run the site at http://localhost:3000       |
| `npm run check`                           | Formatting, lint, types and tests           |
| `npm run build`                           | Production build                            |
| `npm run format`                          | Fix formatting                              |
| `npm run db:up` / `db:down`               | Start or stop PostGIS and Soketi (Docker)   |
| `npm run db:generate`                     | Write a migration after a schema change     |
| `npm run db:migrate` / `db:seed`          | Apply migrations / load the fixed lists     |
| `npm run db:seed:test-users`              | Add 300 made-up people, never on production |
| `npm run test:e2e`                        | Playwright journeys                         |
| `npm run geonames:import -- GB`           | Load places and postcodes                   |
| `npm run admin:grant -- user@example.com` | Make a verified user an admin               |
| `npm run notify:test -- user@example.com` | Send a test live notification               |
| `npm run email:preview`                   | Preview the emails at port 3001             |

`npm run check` needs the local database running.

## Folders

```
.railway/railway.ts   Railway infrastructure
.github/workflows/    verify.yml (pull requests), ship.yml (deploys)
data/                 CSV files for seeding, and photos for the made-up people
docs/deployment.md    Releases, secrets, rollback and backups
docs/dns.md           Domain names, and the DNS records to leave alone
drizzle/              SQL migrations (generated; do not edit once shipped)
scripts/              Seed, GeoNames import, admin and deploy scripts
src/app/              Pages and API routes
src/components/       Components; ui/ holds shadcn on Base UI
src/db/               Schema and connection
src/emails/           React Email templates
src/lib/              Auth, email, files, geography, profile and sign-up logic
tests/unit            No database; tests/db uses a real test database; tests/e2e
```

## Working rules

- Work on `staging`. Never push to `main`, deploy, run a production command or
  delete data unless Dave asks.
- Run `npm run check` before every commit.
- Library APIs change. Next.js docs are in `node_modules/next/dist/docs`. Check
  current docs for Better Auth, Drizzle, React Email, shadcn and Railway too.
- Choose the simplest sensible option and record it under Decisions in `PLAN.md`.
- No AWS code or dependency, including `@aws-sdk/*`.
- Never use `--confirm-destructive` with Railway.
- The header, footer, home page, sign-up, activity center and colours copy the original site
  (`tutorseekers-co-uk`). Use the theme tokens in `globals.css`. The logo has
  pale lettering: always show it on the dark `primary` colour.
- Links to pages that do not exist yet use `PlaceholderLink`, which stays put.
- Tutors' profile words wait for an admin (`src/lib/profile`, `src/lib/admin`). Show other people
  only what is approved: never use `getOwnProfile()` for someone else's page.
- What people may see of each other is decided in `src/lib/profile/public.ts`.
  Lists of people use its `isShown` and `getPeople()`.
- The tutor search is in `src/lib/search`. It measures from a tutor's town, never their postcode.
- To tell someone about something, call `notify()` in `src/lib/notifications.ts`
  after saving your change. It saves the notification and shows it live.
- Messages between people are in `src/lib/messaging`. Each person deletes only their own copy.
- People's files go through `src/lib/files`, which removes where they were taken.
  Locally they are kept in `.uploads`. They never get a public address.
- Places are never deleted or renumbered: users' profiles point to them.

## Security rules

- Secrets live in environment variables. Commit only `.env.example`, no values.
- Validate all input on the server. Check the session and role on the server for
  every protected page and action (`src/lib/session.ts`).
- The server decides roles. Public sign-up is `parent`, `student` or
  `tutor` only.
- Never log passwords, tokens, links, full postcodes or addresses.
- DBS certificates are for their tutor and admins only (`src/lib/profile/dbs.ts`).
- Never put personal details in a URL or in browser storage.
- Other users may only ever see someone's town, never a postcode or address.
- Google sign-in goes through `src/lib/google`, never Better Auth's own endpoints.
- Do not reveal whether an email address has an account.
- Soketi only ever carries "look again". Never send words or details through it.
- Use only made-up people in seeds, tests and staging.

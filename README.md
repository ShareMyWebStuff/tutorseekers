# TutorSeekers

A website connecting parents and guardians with tutors.

## Run it on your computer

You need [Node.js 22 or newer](https://nodejs.org) and
[Docker Desktop](https://www.docker.com/products/docker-desktop/), with Docker
running. On Windows, use Command Prompt rather than PowerShell.

```bash
git clone --branch staging https://github.com/ShareMyWebStuff/tutorseekers.git
cd tutorseekers
npm ci
npm run setup
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. `npm run setup` writes a `.env` file with settings
that work on your computer. It is never committed.

**Emails** are printed in the terminal running `npm run dev`. After signing up,
copy the "verify" link from there into your browser.

**Places and postcodes** come from GeoNames. Load them once, which takes a few
minutes. Until then, sign-up asks for a typed town, and searches find nothing.

```bash
npm run geonames:import -- GB
```

**Made-up people** for trying the tutor search and messages: 100 tutors, 100
parents and 100 students. Load the places first, so that searching by location
finds them.

```bash
npm run db:seed:test-users
```

Sign in as `tutor1@example.com`, `parent1@example.com` or `student1@example.com`
(up to 100) with the password it prints. You can run it again at any time to put
them back as they were.

**Live notifications** come from Soketi, which `npm run db:up` also starts. Sign in,
leave the page open, then run this to see one arrive:

```bash
npm run notify:test -- you@example.com
```

If your `.env` is older than this feature, copy the five `SOKETI_` names from
`.env.example`, with the values in `scripts/setup-env.ts`.

**An admin account:** sign up and verify as normal, then run:

```bash
npm run admin:grant -- you@example.com
```

## Check your changes

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run check`      | Formatting, lint, types and tests                    |
| `npm run build`      | Production build                                     |
| `npm run test:e2e`   | Browser tests. Run `npm run build` first, every time |
| `npm run db:migrate` | Bring your database up to date after pulling changes |

The first time you run the browser tests, install their browser:

```bash
npx playwright install chromium
```

To stop the database, use `npm run db:down`. Your data is kept.

## More

- [PLAN.md](PLAN.md): what is being built, progress and decisions
- [TODO-DAVE.md](TODO-DAVE.md): what only Dave can do
- [docs/deployment.md](docs/deployment.md): releases, secrets, rollback, backups
- [docs/dns.md](docs/dns.md): pointing tutorseekers.com at the site
- [AGENTS.md](AGENTS.md): rules for AI coding tools

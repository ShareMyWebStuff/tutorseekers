# Deployment

| Branch    | Environment | What happens on a push                  |
| --------- | ----------- | --------------------------------------- |
| `staging` | Staging     | Checks run, then staging is deployed    |
| `main`    | Production  | Checks run, then production is deployed |
| Any other | None        | Checks run when you open a pull request |

If the GitHub secrets are missing, the checks still run and the deploy is
skipped with a note.

Each deploy: creates any missing Cloudflare buckets, shows and applies changes
to `.railway/railway.ts`, gives Soketi a public address if it has none, builds the `Dockerfile`, updates the database, then
waits for `/api/health`. If any step fails, the old version stays online.

**A deploy can never delete a Railway service, volume or setting.** If a change
would, Railway refuses it and the deploy stops. Do not work around this with
`--confirm-destructive`. Make the deletion yourself in Railway's dashboard, after
taking a backup.

## One-time setup

Do these in order. Steps 1 to 5 get staging running.

### 1. Resend (email)

1. Create an account at https://resend.com.
2. In **Domains**, add your domain and create the DNS records it shows.
3. In **API Keys**, create one key for staging and one for production, with
   "Sending access" only.

### 2. Cloudflare (files)

1. In https://dash.cloudflare.com, open **R2** and turn it on. Cloudflare asks
   for a payment card.
2. Copy your **Account ID** from the R2 page.
3. In **Manage API tokens**, create a token with **Admin Read & Write**. Copy
   the **token value**, not the S3 keys.
4. Photos and videos need a second, weaker token for the site itself. The first
   deploy must have run, so that the bucket exists. In **Manage API tokens**,
   create one with **Object Read & Write**, for the bucket
   `tutorseekers-staging-photos` only. Copy its **Access Key ID** and **Secret
   Access Key** into step 4. Production needs its own, for
   `tutorseekers-production-photos`. Until then the site works, but says that
   photos, videos and certificates cannot be added yet.

### 3. Railway

Install its command-line tool and sign in:

```bash
npm install --global @railway/cli@5.91.2
```

```bash
railway login
```

Create the project, from the repository folder. It comes with a `production`
environment, so add `staging`:

```bash
railway init --name tutorseekers
```

```bash
railway environment new staging
```

Create the staging database, Soketi and web service. Read the plan before applying it:

```bash
railway config plan --environment staging
```

```bash
railway config apply --environment staging
```

Give the web service an address:

```bash
railway domain --service web --environment staging
```

Soketi sends the live notifications. Each deploy gives it an address by itself,
so there is nothing to do for it here or in step 4.

### 4. Railway settings

In Railway, switch to the **staging** environment, open **web**, then
**Variables**. Add these, and click **Deploy** if it offers to.

| Variable               | Staging                                      | Production                         |
| ---------------------- | -------------------------------------------- | ---------------------------------- |
| `APP_URL`              | The address from step 3, with `https://`     | `https://your-domain`              |
| `RESEND_API_KEY`       | The staging key                              | The production key                 |
| `EMAIL_FROM`           | `TutorSeekers Staging <staging@your-domain>` | `TutorSeekers <hello@your-domain>` |
| `EMAIL_OVERRIDE_TO`    | Your address. Every staging email goes here  | Do not set                         |
| `STAGING_PASSWORD`     | A long password you make up, for visitors    | Do not set                         |
| `GOOGLE_CLIENT_ID`     | From "Google sign-in" below                  | From "Google sign-in" below        |
| `GOOGLE_CLIENT_SECRET` | From "Google sign-in" below                  | From "Google sign-in" below        |
| `R2_ACCOUNT_ID`        | Your Cloudflare Account ID, from step 2      | The same                           |
| `R2_ACCESS_KEY_ID`     | From step 2, part 4                          | From step 2, part 4                |
| `R2_SECRET_ACCESS_KEY` | From step 2, part 4                          | From step 2, part 4                |

`APP_URL` must have no slash at the end. Railway makes up the database password
and `BETTER_AUTH_SECRET` itself, and `.railway/railway.ts` sets the rest.

A variable added in Railway but not listed in `.railway/railway.ts` counts as
something to delete, so the next deploy stops. Add it to the file as well, using
`preserve()`.

#### Google sign-in

Without these two values the site works, but the Google buttons say they are not
available yet. In https://console.cloud.google.com, choose or create a project:

1. Open **Google Auth Platform** and fill in the app name, support email and
   **External** audience. Only the basic `openid`, `email` and `profile` scopes
   are used.
2. In **Clients**, create a client of type **Web application**.
3. Under **Authorized redirect URIs**, add `APP_URL` followed by
   `/api/auth/callback/google`, such as
   `https://your-domain/api/auth/callback/google`. It must match exactly.
4. Copy the client ID and secret into the two variables.
5. While the app's status is **Testing**, only the test users you list can sign
   in. Publish it in **Audience** before launch.

Use a separate client for staging and production. The original site's client also
works if you add the new redirect address to it. To try it on your computer, add
`http://localhost:3000/api/auth/callback/google` to the staging client, and put
both values in `.env`.

### 5. GitHub secrets

In Railway, open **Project Settings > Tokens** and create one token for the
staging environment, and one for production when you are ready. In GitHub, open
the repository's **Settings > Secrets and variables > Actions** and add:

| Secret                     | Value                            |
| -------------------------- | -------------------------------- |
| `RAILWAY_TOKEN_STAGING`    | The Railway token for staging    |
| `RAILWAY_TOKEN_PRODUCTION` | The Railway token for production |
| `CLOUDFLARE_ACCOUNT_ID`    | From step 2                      |
| `CLOUDFLARE_API_TOKEN`     | From step 2                      |

Leave out `RAILWAY_TOKEN_PRODUCTION` until you want `main` to deploy.

### 6. First staging deploy

In GitHub, open **Actions > Ship**, choose the latest run on `staging`, then
**Re-run all jobs**. When it is green:

1. Open the staging address. Any username works, with your staging password.
2. Load the places, as in "Load GeoNames data" below.
3. Sign up with a made-up person. The email arrives at `EMAIL_OVERRIDE_TO`.
4. Check that visitors get separate limits. On two different connections, such as
   home broadband and a phone's mobile data, enter a wrong password over and over.
   When one is told to wait, the other should still be able to try. If both are
   blocked, Railway's `X-Real-IP` header is not arriving as expected.

### 7. Production

Repeat the commands in step 3 with `--environment production` in place of
staging, then step 4 with the production values. To use your own domain, for
staging or production, follow [dns.md](dns.md).

Then add `RAILWAY_TOKEN_PRODUCTION` to GitHub and merge `staging` into `main`.

## Normal releases

1. Push to `staging` and wait for **Actions > Ship** to go green.
2. Check the staging site.
3. Open a pull request from `staging` to `main`, and merge it.

To deploy from your own computer, set `CLOUDFLARE_ACCOUNT_ID` and
`CLOUDFLARE_API_TOKEN` in `.env`, sign in to Railway, then run:

```bash
npm run ship:staging
```

## Load GeoNames data

This runs inside the deployed site, so the site must be deployed first. The
first time, Railway asks you to register an SSH key.

```bash
npm run geonames:staging -- GB
```

```bash
npm run geonames:production -- GB
```

It is safe to repeat whenever you want fresh data. It changes everything in one
go, or nothing. It stops if the new files have over 10% fewer rows than last
time. If you are sure they are right, add `--force`.

## Made-up people on staging

This adds 300 made-up people to staging, or puts them back as they were. Load the
places first. It refuses to run on production, as their password is in the code.

```bash
npm run test-users:staging
```

## Live notifications

Soketi runs as its own service, **soketi**, and has no data to back up. If it
stops, the site carries on: notifications are saved, and show on the next page.

To check it, sign in on the site and leave the page open. Then run this with that
account's email address. The number on the envelope icon should go up without
reloading:

```bash
railway ssh --environment staging --service web -- npm run notify:test -- user@example.com
```

If it only appears after reloading:

1. In Railway, check that **soketi** is running, and has an address on port 6001
   under **Settings > Networking**.
2. Check that **web > Variables** shows that address in `SOKETI_PUBLIC_URL`. If
   it does not, redeploy **web**.
3. Look for "Live notification not sent" in the logs of **web**.

Keep Soketi at one copy. Several copies need Redis, or some people miss out.

## Make an admin

They must have signed up and verified their email first.

```bash
railway ssh --environment production --service web -- npm run admin:grant -- user@example.com
```

## Roll back

In Railway, open **web > Deployments**, find the last good one, and choose
**Rollback** from its menu. Then undo the change in Git too, or the next push
brings it back.

A rollback does not undo database changes. Migrations should therefore only add
things: remove an old column in a later release, once nothing uses it. If a
migration damaged data, restore a backup.

## Back up and restore

**Automatic.** In Railway, open **database > Backups** and turn on a daily and a
weekly schedule for production. Restoring one from that page replaces all the
current data with the backup.

**By hand,** before anything risky. This saves a copy on your computer. It holds
personal details, so keep it somewhere safe and delete it when you are done. On
Windows, use Command Prompt: PowerShell can damage the file.

```bash
railway ssh --environment production --service database -- pg_dump -U tutorseekers -Fc tutorseekers > tutorseekers.dump
```

Check that the copy can be read. This lists its contents and changes nothing:

```bash
docker run --rm -i postgis/postgis:17-3.5 pg_restore --list < tutorseekers.dump
```

To look inside a copy, restore it into a separate local database, never over a
live one:

```bash
docker compose exec -T db createdb -U tutorseekers restored
```

```bash
docker compose exec -T db pg_restore -U tutorseekers -d restored < tutorseekers.dump
```

Practise a restore on staging before you rely on it. Never copy production data
to staging: staging is for made-up people only.

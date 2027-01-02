# TutorSeekers: foundation build plan

You are building the foundations of TutorSeekers, a website that connects parents with tutors. Tutors will later run their lessons from it. This plan covers the foundations only.

**Target repository:** `https://github.com/ShareMyWebStuff/tutorseekers`. All code, commits and branches go here and nowhere else. Every other repository named in this plan is read-only.

## How to work

1. Read this whole file before writing any code.
2. Do **one phase at a time**, in order. Break the phase into a task list and work through it.
3. At the end of a phase, run `npm run check` and the phase's "Done when" list. Fix anything that fails.
4. Commit the phase to the `staging` branch, tick it off under **Progress**, and write a short summary: what was built, what was tested and what I need to do.
5. **Stop and wait for me to say "next".**
6. Ask me only if a decision is expensive to undo. Otherwise choose the simplest sensible option and record it under **Decisions**.
7. Never push to `main`, run a production command or delete data unless I ask.
8. Library APIs change. Check the current official documentation before using Next.js, Better Auth, Drizzle, React Email, shadcn or Railway infrastructure as code. If this plan disagrees with the docs about an API, follow the docs and tell me.

## Progress

- [x] Phase 1: Project, tooling and theme
- [x] Phase 2: Database
- [x] Phase 3: GeoNames import
- [x] Phase 4: Authentication and emails
- [x] Phase 5: Step-by-step sign-up
- [x] Phase 6: Nearby places search
- [x] Phase 7: Railway and Cloudflare deployment
- [x] Phase 8: Final review

## Decisions

Phase 1
- Dave asked for all phases to run without stopping, replacing "stop and wait" in How to work.
- TypeScript 5, not 7: the Next.js ESLint rules do not support TypeScript 7 yet.
- The shadcn website was unreachable, so its components were built from shadcn's own GitHub source (Base UI, "Vega" style). Buttons and inputs are 44px high, for phones.
- Dropdowns use the browser's own select, which works best on phones and with a keyboard.
- Next.js cache components are off. Most pages depend on who is signed in.
- Font: Figtree, served from our own site. It is close to the logo's lettering.

Phase 2
- `npm run setup` writes a local `.env`, because `.env.example` must hold no values. Local PostGIS uses port 5433, so it does not clash with another PostgreSQL.
- Deploys run migrations with a small script of ours, so Drizzle's development tool is not needed on the server.
- Subject levels are stored in groups (academic, music grades and so on). The old subject categories are left out for now: nothing uses them yet.
- An extra `request_limits` table counts searches and sign-ups. Better Auth deletes old rows from its own table, so sharing that one would not be reliable.
- drizzle-kit wrongly puts quotes around `geography(Point, 4326)` in new migrations. If you add another such column, remove the quotes by hand.

Phase 3
- Real import on 30 December 2026: 43,655 places, 1,839,678 postcodes and 3,002 districts, in about a minute. A second run changed nothing.
- Compared with the old list of 18,959: no rule looks wrong. The old list held alternative names too, so it covers only 8,099 different places. Over half of the new ones were added to GeoNames after the old list was made.
- 179 old rows have no match. 94 are historical records we leave out on purpose. Many looked like big places: the old "York" 12105022 is the Archdiocese of York. The real York, London and Rochester are all there. Of the rest, 67 are still listed by GeoNames but were left out as duplicates, 15 are no longer in GeoNames and 3 are now commons.
- Only the UK, Canada and the Netherlands have a separate full postcode file, so only they load districts. Elsewhere the one file is loaded as postcodes.
- When places are still tied after every label, both show their county, such as "Newton ( Essex )" twice.
- A district with several names in the file keeps its most common one.
- `--from DIRECTORY` loads files you have already downloaded, in case the GeoNames site is slow or blocked.

Phase 4
- Better Auth's own sign-up endpoint is switched off. Ours saves the login and profile in one transaction, so there is never half an account, and only ours can choose a role.
- Admins cannot make other admins, change roles or impersonate people through the web. `npm run admin:grant` is the only way.
- If someone signs up with an address that already has an account, they see the same "check your email" page. No email is sent.
- After verifying, people sign in themselves. A link opened on another device should not sign that device in.
- Welcome emails keep the old introduction, but do not promise features that are not built yet.
- The change-email form is on the dashboard, as that email needs somewhere to start.
- Resetting a password signs the person out everywhere.

Phase 5
- The only country offered is the United Kingdom, as that is the only place data we load.
- Someone can type a town only if the lookup fails or finds nothing. The server checks that a chosen town really is within 15 miles of the postcode.
- The browser's back button also moves between steps, because leaving the page would lose the form.
- The sign-up lookup is open to visitors, so it allows 30 searches a minute from each internet address.
- Playwright runs against a production build with its own local database and made-up places.

Phase 6
- `SW1` averages `SW1A`, `SW1E` and so on, but not `SW10` or `SW11`, which are different areas.
- A partial postcode we do not hold, such as `M20 9`, also falls back to its district and says so.
- Postcodes are sent in the request body, so they never appear in a URL or server log.

Original design (31 December 2026)
- Dave asked for the header, footer, home page and colour theme of **[co-uk]**. This replaces the theme, logo and header rules in Phase 1. The favicon and app icons come from the picture Dave supplied.
- Links and buttons to pages that are not built use `PlaceholderLink` and stay on the page. Only Home, Sign In, Sign Up, Become a Tutor, the FAQs and the legal pages lead anywhere. The hero's search button did nothing until the tutor search was built (below).
- The home page and the logo take signed-in people to the dashboard (later the activity center), as the original did with its member area.
- `subject_level_groups` says which levels each subject has, from the original seed. Subject categories are still left out: nothing uses them.
- Some original colours miss WCAG AA for small text: grey and teal text, and white on orange. They were kept so the design matches. `tests/e2e/helpers.ts` lists them, and everything else is still checked.
- The original footer has no GeoNames credit, which the licence requires, so it now sits beside the place search.
- Emails keep the earlier gold logo and navy colours for now.
- The legal pages are at `/company/legal/terms`, `privacy`, `cookie` and `safeguarding`, with the wording of **[co-uk]**. They replace the placeholders at `/terms`, `/privacy` and `/safeguarding`, and keep a draft notice until the wording is approved.

Original sign-up (1 January 2027)
- Dave asked for the sign-up steps to look and behave like **[co-uk]**, apart from the postcode lookup. This replaces the sign-up layout, wording and dropdowns chosen in Phase 5.
- Students can sign up, as on the original. `student` is a new role that gives the same details as a parent.
- Phone and mobile are no longer asked for, as the original did not. Their columns stay in `profiles`.
- Kept from Phase 5, unlike the original: nothing is saved in browser storage or the URL, and we do not say if an address already has an account.
- The GeoNames credit was removed from the location step at Dave's request. It remains on `/places`. The licence asks for a credit, so a public page should carry one before launch.

Become a Tutor page (1 January 2027)
- `/become-a-tutor` copies the page of **[co-uk]**, linked from the header, phone menu and footer. Its sign-up buttons open `/sign-up?type=tutor`, with Tutor already chosen. "Talk to us" and "Learn more" are placeholders until there is a contact page.
- The wording is unchanged, so it describes things this site does not do yet, such as payments, video lessons, courses and tutor search. Check it before launch.

Original sign-in (1 January 2027)
- Dave asked for `/sign-in` to look like `/auth/sign-in` of **[co-uk]**. It keeps our address, `/sign-in`, and our error wording. It shares its parts with the sign-up page.
- The wording is unchanged, so it mentions lessons, messages and progress, which are not built yet.

Activity center (1 January 2027)
- Signing in, the home page and the logo now lead to `/member/{user id}/activity-center`, copied from **[co-uk]**. It replaces the dashboard as the landing page. `/member` leads to your own, for links that cannot know the ID. Our IDs are random text, not numbers.
- Each account type sees the original's cards. At Dave's request every link and button on the page is a placeholder, until its page is built.
- Tutors always see "Get verified", as most of those steps are not built. An admin's "Verify" button is a link when something is waiting; nine of the fifteen are for things that are not built. Tutors do not see "Payments", which the original adds once a payment provider is connected.
- `/dashboard` still works, and holds the change-email form and the link to `/places`, but no page in the signed-in menu leads to it.
- `react-icons` was added, so the icons match the original.

Profile pages (1 January 2027)
- Dave asked for the whole profile page of **[co-uk]** and every page it opens. It is being built in stages:
  1. The profile page, About You and Profile Details (done)
  2. Languages and subjects (done)
  3. Photo and video (done)
  4. Qualifications (done)
  5. Availability, with holidays and illness (done)
  6. The public profile, and the tips pages (done)
  7. Admin checks of tutors' words, photos, videos, qualifications and DBS (done)
- "Create / Amend Profile" opens `/member/{user id}/profile`. Tutors, families and admins see different pages, as on the original. Anyone who opens someone else's is sent to their own.
- At Dave's request every orange button on the profile page is one size, set by `profileButton` in `src/components/profile/cards.tsx`. The original had several.
- Parts from later stages are shown empty, with placeholder links. They count as missing in a tutor's profile strength, and photos and videos only count once approved.
- A tutor's title and About You wait for an admin before others see them, in `profile_title_changes` and `profile_about_changes`. The approved words stay up meanwhile. Parents', students' and admins' words need no check, as on the original.
- The original's automatic check of the words used Amazon's AI, so it is left out. Its `user_details_unverified` and `user_verifications` tables are not needed: what is waiting can be seen from the tables above.
- Tutors see their waiting title. The original hid it until it was approved, which looked as if it had not been saved.
- A tutor's Profile Details only has the title and tutoring choices. The original also checked name and address fields it did not show. Those belong to "Amend Personal Info", which is not built.
- Parents, students and admins choose their town from a list after entering a postcode, as in sign-up, so it always matches the postcode.
- "Discard changes" only drops what has not been saved. On the original it also withdrew words already sent for checking.
- Subjects and languages are for tutors only, need no check, and show at once, as on the original. Rates are kept in pence.
- On the original, unticking a level while editing a subject did nothing, and levels with different rates were listed under one rate. Here unticked levels are removed, and each rate has its own line.
- The list of languages and how well they are known comes from the original's seed, with "Vietnamese" spelt correctly.
- "Add your own" subject and "Help Centre" lead nowhere, as neither is built. The original's "Add your own" did nothing either.
- Everyone can have up to 5 profile photos, and tutors 2 videos, as on the original. They choose one of each to show, once an admin has approved it. Until then the profile keeps the outline of a person.
- Uploads go through our server, which opens each file to check what it is. The original sent them straight to Amazon and never looked. Photos are saved again as square JPEGs of up to 1024 pixels.
- Cameras and phones hide the place a photo or video was taken inside the file. That is removed, as others may only know someone's town. Action cameras can record a route in another way, which is not removed.
- Videos are not converted, so a few kinds, such as some iPhone ones, may not play in every browser. The length is advice and is not checked, as on the original.
- Files have no public address. `/api/media/{id}` checks who is asking each time.
- Tutors can have up to 10 qualifications, each with its subjects and its own certificate. Any change means an admin has to check it again, as on the original. They count towards profile strength as soon as they are added, as on the original.
- The original threw away the "Qualification name" without saying so. Here it is saved, and is optional. It also refused institutes under 4 letters while suggesting "AQA" and "OCR", so 2 is enough here.
- The certificate is sent with the details when the qualification is saved. The original sent it first, which left files behind when someone gave up.
- Certificates can be PDFs, which are kept exactly as they are and are downloaded rather than opened, as they can hold scripts. Only the tutor and admins can open them. The original's separate page of certificates is left out, as each one is shown where it is edited.
- Availability is either every day between two dates, or chosen weekdays, with or without an end. The original's monthly and yearly kinds could not be added on any page, so they are left out. Two that overlap are refused, as on the original.
- Dates and times are kept as on a UK clock, and the pages say so. The original had settings for the time zone and lesson length, but no page to change them, so there are none here. Its list of hour-long slots is left for when bookings are built, as it can be worked out from these.
- Holidays and illness can last many days. The original needed a new entry for each day. Parents and students have this page too, from the activity center, as on the original. Nobody is told about it yet, as bookings are not built.
- The note about time away can be about someone's health, so only they can ever see it. Others will only see that they are unavailable.
- Availability counts towards profile strength unless it has all ended.
- R2 only accepts Amazon's way of signing requests. `src/lib/files/r2.ts` does that in a few lines, so there is still no Amazon package. It matches the published example but has not been tried with the real R2 yet.
- Uploads skip `src/proxy.ts`, because Next.js cuts files over 10MB short there. They need a signed-in user, so staging's password is not needed as well.
- The original said videos are checked automatically first. That used Amazon's AI, so it is left out.
- Closing an account is not built. When it is, it must delete the person's files as well as their rows.
- `/members/{user id}` is what other people see. As on the original, anyone can open a tutor's page, even signed out. Unlike the original, only tutors, admins and the person themselves can open a parent's or student's, as families are not advertising.
- It shows a preferred name and town, never a county, full name, address or postcode. Only approved titles, words, photos, videos and qualifications appear, and never a certificate or a note. `src/lib/profile/public.ts` decides all of this.
- Admins, banned people and anyone who has not verified their email have no such page.
- "Last online" is saved at most every five minutes, in `profiles.last_online_at`. People who have not been back since it was added show when they joined. Your own page still says "Now".
- Booking requests on that page are placeholders, as that part is not built. "Back to Search" works since the tutor search was added (below). Messages, favourites and visits were added on 2 January 2027 (below).
- A tutor's "Teacher", "Student" and "Degree" answers are their own word, as on the original. "DBS Verified" is ours: it needs a certificate that an admin approved and that is still in date.
- The original kept the tips pages under Profile Visits. Ours are `/member/{user id}/profile/tips` for tutors and `/guide` for families, as the profile is what leads there. The tips page uses the profile's own checklist, because the original's two lists gave different percentages.
- Admins check things at `/admin/verify/{what}`: photos, videos, titles, About sections, qualifications and DBS certificates, the longest wait first. One page does them all; the original had a page for each. They approve each one, or send it back with a note that only its owner sees.
- An answer only counts if the thing is still exactly as the admin saw it, so nothing newer is approved unseen, and two admins cannot both answer.
- An approved photo or video shows at once, unless the person already shows another. On the original they had to go back and choose it.
- The owner gets a notification under the message icon. It says what was approved or needs changes, but not the note.
- `admin_checks` records which admin approved or turned down what, and when. The original kept this in each table.
- Admins can open every photo, video and certificate, as they have to check them.
- Tutors add DBS certificates at `/member/{user id}/verification/dbs`, in `dbs_certificates` and `dbs_files`: the number, issue date and up to 4 files. They can keep 5. They count for 12 months from the issue date, as on the original, and older ones are refused, as they would expire at once.
- Only the tutor and admins can open a DBS certificate, and browsers are told not to keep a copy. Tutors can delete theirs, which the original did not allow. Others only see whether the DBS is verified.
- The admin compares the name, number and date by eye. Nothing asks the DBS itself, as on the original.

Profile Visits and Favourites (2 January 2027)
- Dave asked for both pages of **[co-uk]**, at `/member/{user id}/profile-visits` and `/favourites`, in the tables `profile_visits` and `favourites`. Only the structure came across: no old visits or favourites were copied, as people have new accounts.
- As on the original, tutors see who looked at them and who saved them. Parents, students and admins see the tutors they looked at ("My Tutors") and saved. Tutors get a second list once they have looked at another tutor.
- `profile_visits` has one row for each visitor and tutor, with the latest time, as on the original. The pages show the last 30 days. Older rows stay until the person looks again or an account is deleted.
- Only visits to tutors' pages are saved. The original also saved tutors' visits to families, but never showed them to anyone.
- Tutors cannot save other tutors. The original let them, but then had no page that showed them.
- Admins' visits and favourites are never shown to tutors. The original listed them as "Member". Banned people are left out too.
- The lists show a town but no county, as only the town may be shown. There are no ratings or "Top Rated", as reviews are not built. "Find a Tutor" leads to the tutor search (below).
- "New" means the last 24 hours on both pages. On the original every favourite said "New", however old.
- The tip that a photo brings "up to 3x more favourites" was reworded, as nothing backs it up.

Google sign-in (1 January 2027)
- Dave asked for Google on sign-in and sign-up, as in **[co-uk]**. This replaces "Google login" under Not in this build.
- It works as the original did. Someone with no account is sent to sign-up, with their name filled in, and finishes with Google on the last step. They need no password or verification email, as Google has verified the address.
- The original put the sign-up details in the URL and browser storage during the trip to Google. Ours keeps them in the `verification` table for up to 30 minutes, and the browser only gets a random cookie.
- A verified password account with the same address is linked automatically. An unverified one is refused, because someone else may have made it with that address.
- Without `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` the site still works, and the button says Google is not available yet.
- The tests use a stand-in for Google (`tests/fake-google.mjs`). It has not been tried with a real Google client yet.

FAQs page (1 January 2027)
- `/company/faq` copies the page of **[co-uk]**, linked from the footer. Spelling and punctuation were corrected; the meaning is unchanged. The answers describe bookings, cancellation fees and homework, which are not built yet. Check them before launch. The same goes for the questions in the families' guide, which mention a secure video platform.

Live notifications (1 January 2027)
- Dave asked for Soketi, so that messages and notifications can arrive live. This replaces "leave behind Pusher/soketi" under Reference repositories.
- Soketi is a third Railway service, with one copy and no volume. Each deploy creates it, makes up its secret and gives it an address.
- Soketi only says "look again". The words come from our own server, which checks who is asking, so nothing private passes through it.
- Notifications are saved in a `notifications` table first, so people who are away see them later, and nothing is lost if Soketi is down.
- Browsers learn Soketi's address from our server while the site runs. The original fixed it when the site was built, which is easy to get wrong. The content security policy moved to `src/proxy.ts` for the same reason.
- Messages and admin checks send notifications. Bookings are not built yet. `npm run notify:test` sends a made-up one.
- The phone menu has no notification icons, as on the original.
- Soketi is rarely updated now. Anything else that speaks Pusher's language, such as Sockudo or Pusher itself, can replace it by changing the `SOKETI_` settings.

Messages (2 January 2027)
- Dave asked for the messages of **[co-uk]**, which open from the activity center. This replaces "messaging" under Not in this build.
- `/member/messages` shows someone's conversations and the one they opened. As on the original, each new message to a tutor starts a new conversation, either person can reply, and ticks show when a message was seen.
- A conversation starts from "Message" on a tutor's public page. Only tutors can be written to first, as on the original's pages. Its server would have accepted anyone's ID; ours checks.
- As on the original, deleting a conversation only removes it for that person, a later reply brings it back with only the new messages, and it is gone for good once both have deleted it.
- The original showed people each other's email address under their name, and sometimes their full name. Here it is only the preferred name and town.
- The latest message puts its conversation at the top. The original kept the order they were started in.
- A message counts as seen when it is on the recipient's screen, not when the page is fetched. "Seen" appears live.
- Messages use `notify()`, so they show under the message icon, which now opens this page. Reading or deleting a conversation deletes its notifications, as they hold the start of each message.
- On a phone the list and the conversation are separate screens. The original put one under the other.
- The original's "All" and filter buttons did nothing, so they are left out. So are the groups, people search, single-message delete and blocking in its code, as no page used them. Its separate page for writing to a tutor is left out too, as nothing linked to it.
- The original also sends messages about bookings, payments and courses. Those come with those parts.
- People can send 20 messages a minute. Nobody can write to a banned person.

Phase 7
- A `Dockerfile` rather than Railway's automatic build, so the exact image can be built and tested on any computer.
- The database is a plain PostGIS service with a volume, because Railway's own PostgreSQL has no PostGIS. It has no public address.
- Railway makes up the database password and `BETTER_AUTH_SECRET`. The other values are typed into Railway once.
- Railway's `--yes` refuses any change that deletes something. That is what stops a deploy, so `--confirm-destructive` is never needed.
- `/api/health` also fails if a setting is missing, so a half-configured version never goes live.
- Repository secrets with the environment in their name, such as `RAILWAY_TOKEN_STAGING`. Each branch can only read its own.
- `verify.yml` runs the Playwright journeys too.
- Staging uses the browser's own password box. The health check and the logo in emails are left open.
- The content security policy allows inline scripts, because Next.js needs them for pages built in advance.

Phase 8
- Next.js was adding its own text to `AGENTS.md` whenever the site ran, so that is switched off.
- The search says "the 50 closest" when it reaches that limit, because in a city they are all within a few miles.

Tutor search (2 January 2027)
- `/tutor-search` copies the page of **[co-uk]**: subject, level, location, lesson start, the same filters, and 20 tutors a page. The header, footer, home page and hero search lead to it. Anyone can use it, as anyone can open a tutor's page.
- Every choice is in the address, so a search can be shared and the back button works. A full postcode is shortened to its sector (`M20 2RN` to `M20 2`) before it gets there.
- A location finds tutors whose **town** is within 15 miles, plus everyone who teaches online. Measuring from a tutor's postcode would be more exact, but repeated searches could then work out where they live.
- Tutors who typed their town by hand have no known place, so a location only finds them if they teach online. A place we do not know gives online tutors only, and says so.
- "Tutor online" now shows only online tutors (the original ignored it), and the top price means "£150 or more" (the original hid dearer tutors).
- Lesson Starting can be blank. With a date, day or time, only tutors with free time that week are shown, leaving out time off. Without a date it means the next seven days.
- There are no ratings, as reviews are not built. Results come nearest first, or by who was online last when there is no location.
- Cards show a town but no county. "All our tutors are verified" became "Look for the DBS tick", as it was not true.
- The original's older `/search` and `/subjects` pages are left out, as its own menu no longer used them.

Made-up users for testing (2 January 2027)
- `npm run db:seed:test-users` adds 100 tutors, 100 parents and 100 students, as the original did, in Byfleet, Woking and Guildford. They use `@example.com` addresses, so no real person gets an email. The password is printed.
- It refuses to run on production, as anyone with the code knows the password.
- Running it again puts their profiles back as they were. Messages, visits and favourites stay, and nobody else is touched.
- They also have weekly availability, which the original lacked, so those filters can be tried. Payment details are left out, as there is nowhere to keep them yet.

Account settings (2 January 2027)
- Dave asked for the Account Settings pages of **[co-uk]**. Reset Password, Change Email and Personal Info open from the activity center. "Settings" still leads nowhere: on the original it was an empty placeholder page.
- As on the original, Reset Password is hidden from people with no password, Change Email is hidden from people who signed up with Google, and Personal Info is for tutors. Everyone else changes their name and town in Profile Details.
- Changing an email address moved here from `/dashboard`. The original put the new address in the URL on the way back. Ours does not.
- Personal Info picks the town from the postcode, as sign-up does. The original let people type any town, which the tutor search could not measure from. Choosing a town also fills in its county.
- Personal Info changes are saved at once, with no admin check, as on the original. Gender is not on the page, as the original left it out too.

## Known limitations

- Never run for real: Railway, Cloudflare and Resend. `TODO-DAVE.md` has the steps.
- The 50-place limit reaches only 1.6 miles in central London and 3.8 miles in south Manchester. The full 15 miles is only covered in remote areas. The tutor search measures the distance to tutors, so it does not have this limit.
- The legal pages are drafts. The original wording describes things this site does not do yet, such as payments, tutor checks and recorded lessons.
- Tutors cannot yet prove their ID or address, or ask for references. Those steps are shown on their verification page, but lead nowhere.
- People cannot yet close their account, and old accounts are not deleted automatically.
- Admins can only check what people submit. They cannot yet look up, change or ban someone from a page.
- Admins cannot read or search messages, and people cannot report or block each other yet. Once both people delete a conversation, nothing is kept.
- `npm audit` reports 9 problems with no safe update yet. One is in a package React Email uses: it needs deeply nested HTML, and visitors can only add short, escaped names to our emails. The other is in drizzle-kit, which only runs on a developer's computer. Check again each month.

## Suggested next steps

1. Get staging running, and test the emails and visitor limits there.
2. The other verification steps: ID, address and references.
3. Close account, and decide what belongs under "Settings".
4. Booking lessons, and reviews, which the tutor search can then show and sort by.

## Stack

| Job | Choice |
|---|---|
| App | Next.js (App Router), TypeScript strict, npm |
| UI | shadcn/ui on its default Base UI, Tailwind CSS |
| Database | PostgreSQL with PostGIS |
| ORM | Drizzle, with SQL migrations |
| Login | Better Auth with its admin plugin |
| Email | Resend, with React Email templates |
| Validation | Zod, shared by browser and server |
| Tests | Vitest, plus Playwright for the main journeys |
| Hosting | Railway |
| File storage | Cloudflare R2, or a folder locally |

## Reference repositories

Read-only. Copy ideas, wording and assets, not architecture.

1. `https://github.com/ShareMyWebStuff/tutorseekers-running-on-ecs`: the **main reference** for the logo, colours and sign-up fields. The code is on the branch `feature/1-create-mono-nextjs-express`; `main` only has a README. Paths below marked **[ecs]** start at `frontend/packages/frontend-uk/`.
2. `https://github.com/ShareMyWebStuff/tutorseekers-co-uk`: a later version, used for what the first repo lacks: email wording and step-by-step form behaviour. Marked **[co-uk]**.

3. `https://github.com/ShareMyWebStuff/template-geo-next-stripe`: the **GeoNames cleansing code**, in `apps/geo-data/`. Marked **[geo]**. Use it for Phase 3 only.

If they disagree, follow the first. If you cannot open the first (it may be private), ask me for the files.

**Do not bring across any AWS code or dependency.** That includes CDK, ECS, SES, S3 and every `@aws-sdk/*` package. Also leave behind MySQL, stored procedures, Express, Redux, NextUI, Pusher/soketi and the monorepo structure.

## Folder structure

```
.railway/railway.ts
.github/workflows/verify.yml     checks on pull requests
.github/workflows/ship.yml       deploys staging and main
public/                          logo
src/app/                         pages
src/components/
src/db/                          schema and queries
src/emails/                      React Email templates
src/lib/                         auth, email, postcode logic
drizzle/                         migrations
data/subjects/                   CSV files for seeding
scripts/seed.ts
scripts/import-geonames.ts
scripts/grant-admin.ts
scripts/setup-buckets.ts
tests/
compose.yaml                     local PostGIS
.env.example
AGENTS.md
CLAUDE.md                        contains only: @AGENTS.md
PLAN.md                          this file
```

---

## Phase 1: Project, tooling and theme

- Create the Next.js app at the root of the target repository, which holds only this file. Keep `PLAN.md`. Create a `staging` branch from `main` and work there.
- Set up Prettier, ESLint and strict TypeScript, with scripts `format`, `format:check`, `lint`, `typecheck`, `test`, and `check`, which runs all of the non-modifying ones.
- Install shadcn and apply the theme below. Light mode only for now.
- Copy the logo (`public/images/general/logo.png`) from **[ecs]**. Resize it for the web, as the original is 3059px wide.
- Do not copy the old `favicon.ico`: it is the default Next.js triangle. Make a favicon and app icons from the logo's gold magnifying glass and graduation cap on a navy background.
- The logo has pale cream lettering, so **always show it on navy**, including in emails. It is unreadable on white.
- Build a header, a footer, a simple home page, and placeholder pages for the safeguarding policy, terms and privacy notice. Mark the placeholders clearly as drafts.
- Write `AGENTS.md`: commands, folder structure, the working rules above and the security rules below. Keep it under 100 lines.

Theme:

```css
/* Brand colours from [ecs] tailwind.config.ts */
--navy: #1C4966;
--navy-dark: #0E2443;
--sky-light: #D2E6F3;
--gold: #E6B25C;

--background: #FFFFFF;
--foreground: var(--navy-dark);
--card: #FFFFFF;
--card-foreground: var(--navy-dark);
--primary: var(--navy);
--primary-foreground: #FFFFFF;
--secondary: var(--sky-light);
--secondary-foreground: var(--navy-dark);
--accent: var(--gold);
--accent-foreground: var(--navy-dark);
--muted: #E8EDF0;
--border: #D2DBE0;
--ring: var(--navy);
--radius: 0.5rem;
```

- Header and footer: navy background, with the logo and white text.
- Use gold for highlights and backgrounds, not for text on white, as it is too pale to read.
- Choose the remaining tokens (muted text, input, destructive) to match. All text must meet WCAG AA contrast.

**Done when:** `npm run check` and `npm run build` pass, and the home page works at 375px and 1440px wide.

## Phase 2: Database

- `compose.yaml` runs PostGIS locally. Scripts: `db:up`, `db:down`, `db:generate`, `db:migrate`, `db:seed`.
- The first migration enables the `postgis` extension.
- Use a small Drizzle custom type for `geography(Point, 4326)`, so distances are in metres.

Tables:

| Table | Key columns |
|---|---|
| Better Auth tables | As its schema generator creates them, including `role` |
| `profiles` | `user_id` (PK, FK), `title`, `gender`, `preferred_name`, `first_name`, `last_name`, `address_line_1`, `address_line_2`, `town`, `county`, `postcode`, `country_code`, `phone`, `mobile`, `place_id` (FK, nullable), `location`, a timestamp for each confirmation in Phase 5, `created_at`, `updated_at` |
| `places` | `geoname_id` (PK), `name`, `label`, `ascii_name`, `country_code`, `admin1_name`, `admin2_name`, `feature_code`, `population`, `location`, `active`, `updated_at` |
| `postcodes` | `country_code` + `code` (PK, uppercase, no spaces), `display_code`, `place_name`, `location`. About 1.8 million rows for GB |
| `postcode_districts` | `country_code` + `code` (PK), `place_name`, `location` |
| `geo_imports` | `id`, `country_code`, `started_at`, `finished_at`, `places_count`, `postcodes_count`, `districts_count`, `status`, `error` |
| `subjects`, `subject_levels` | Fixed lists |

- Add GiST indexes to the location columns, an index for finding places by name, and a `text_pattern_ops` index on `postcodes.code` for partial searches.
- `seed.ts` loads subjects and levels from CSVs based on `apps/database/data/subjects/` in **[co-uk]**. Clean the comment lines at the top of those files. It must be **safe to run on every deploy**: insert or update only, never delete.

**Done when:** a fresh database migrates and seeds, and running the seed twice changes nothing.

## Phase 3: GeoNames import

Load two things for the UK: **populated places** (cities, towns, villages) and **postcodes** (full postcodes and districts).

Command: `npm run geonames:import -- GB`. It accepts one or more country codes and defaults to `GB`. I will run it whenever I want fresh data; it is not part of a deploy.

The original cleansing code is in **[geo]**. Read `src/geonames/read-in-city-file.ts`, `read-in-postcode-file.ts`, `read-in-partial-file.ts` and `src/config/config.ts` before starting. If you cannot open that repo, carry on: everything you need is written below. Rewrite it for PostgreSQL rather than copying it: it writes text files for a MySQL load and builds 15-mile boxes that PostGIS makes unnecessary.

**Rules to keep from it**

- Read places from feature class `P`, and region names from classes `ADM1` to `ADM4` in the same file.
- Where several places share a name, add a region to the label, such as `Newport ( Wales )`. Use the first of these that makes it unique: ADM1, ADM2, ADM3, ADM4, then ADM1 and ADM2 together. Places with a unique name keep the plain name.
- Report rows that are incomplete or point to an unknown region.

**Behaviour to change** (the first three were confirmed by running the code on a small made-up file)

| Old behaviour | New behaviour |
|---|---|
| If any same-named places are still tied after labelling, it deletes all but one place with that name in the whole country, including ones already labelled. The Welsh city of Newport was lost this way in the test | Never delete a place because its label is not unique. Keep both, and show the county |
| Treats the same name in the same area as a duplicate, however far apart. Two villages 40 km apart became one | A duplicate must also be within 2 km |
| Keeps historical, abandoned and destroyed places | Leave them out |
| Keeps the most recently edited duplicate, which can change between imports | Keep the one already in our table. Otherwise use the larger population, then the most recent edit, then the higher ID |

After the first GB import, compare it with `database/data/geo/geo_locations.csv` at the root of **[ecs]** (18,959 places). Report both totals and 20 places that are in the old list but missing from the new one. Tell me if this suggests a rule is wrong.

Sources (check formats against GeoNames' own readme files):

- `https://download.geonames.org/export/dump/{CC}.zip`: places and regions
- `https://download.geonames.org/export/zip/GB_full.csv.zip`: full GB postcodes, such as `M20 2RN`
- `https://download.geonames.org/export/zip/{CC}.zip`: for GB, districts such as `M20`

Cleansing rules:

1. Keep only feature class `P` (populated places).
2. Drop historical, abandoned and destroyed places: `PPLH`, `PPLCH`, `PPLQ`, `PPLW`.
3. Trim names, and skip rows without a name or valid coordinates.
4. Remove duplicates and build labels using the rules above.
5. Postcodes and districts: uppercase, with spaces removed in `code`. If one is listed several times, store one row, using the average position.
6. Skip postcodes without valid coordinates and report how many.

Loading rules:

1. Download and check everything before touching live tables. **Stream the postcode file** rather than holding it in memory, and load it with PostgreSQL `COPY`.
2. Load into temporary tables, then update the live tables **in one transaction**.
3. Match places on `geoname_id`: insert new ones and update changed ones. Match postcodes and districts on their code, and remove ones that no longer exist (nothing links to them).
4. Places missing from the new file become `active = false`. **Never delete or renumber a place**, because users' profiles point to it. **[co-uk]** rebuilt its location table with new IDs on each load, so a saved location could end up pointing at a different place.
5. Stop without changing anything if the new file has over 10% fewer places, postcodes or districts than the last successful import. Allow `--force` to override.
6. Prevent two imports running at once, using a PostgreSQL advisory lock.
7. Record each run in `geo_imports` and print a summary for places and postcodes: added, updated, deactivated or removed.

Credit GeoNames in the footer, as its licence requires.

**Done when:** a real GB import works; a second run reports no changes; tests using small fixture files cover the cleansing rules (including two Newports and two Newtons), the labels, the 10% check, and a user's place surviving a reload.

## Phase 4: Authentication and emails

Roles: `admin`, `tutor`, `parent`.

- Public sign-up can only create `tutor` or `parent`. **The server decides this.** A request asking for `admin` must be rejected.
- Create admins only with `npm run admin:grant -- user@example.com`. It must require an existing, verified account.
- Email and password login, minimum 8 characters, with email verification required before sign-in.
- Pages: sign in, forgot password, reset password, verify email (with a resend button), and a protected dashboard showing name, role and location.
- Check the session and role on the server for every protected page and action. Do not rely on hiding links or on middleware alone.
- Keep Better Auth's rate limiting on, using database storage so limits survive restarts.
- Do not reveal whether an email address already has an account.

The **[ecs]** site sent a verification email on sign-up and a password reset email. Its templates were stored in AWS and are not in the repo. Use the wording from **[co-uk]** (`lib/auth.ts`, `lib/email/auth-email.ts` and `emails/`, under `apps/web/`), which also added the others:

| When | Email |
|---|---|
| Account created | Verify your email address |
| Email verified | Welcome, with separate wording for tutors and parents |
| Reset requested | Password reset link |
| Password changed by reset | Confirmation that it was changed |
| Email change requested | Confirm the change, sent to the current address |

- Build one shared layout and reuse the old wording, but use the logo and colours from Phase 1.
- Send HTML and plain text. Never log tokens or links in staging or production.
- Outside production, send every email to `EMAIL_OVERRIDE_TO` with the intended recipient in the subject. If there is no Resend key locally, print the email to the console.
- Log failed sends, and let the user request another verification email.

**Done when:** all five emails preview correctly, and tests cover sign-up, verification, reset and the rejected `admin` request.

## Phase 5: Step-by-step sign-up

Fields and rules: `src/schemas/auth/register-*.ts` and `src/constants/` in **[ecs]**. Step order and form behaviour: `components/auth/sign-up-wizard.tsx` and `components/auth/signup-wizard/` in **[co-uk]**, under `apps/web/`.

The old **[ecs]** site created the login first and asked for details afterwards. Here the account is created **only at the last step**.

| Step | Everyone | Tutors also give |
|---|---|---|
| 1. Account type | Dropdown: Parent / Guardian or Tutor | |
| 2. Name | Preferred name (2–50 characters) | Title (Miss, Mrs, Ms, Mr, Mx, Dr, Prof), gender (Female, Male, Prefer not to say), first name, last name, phone and mobile (both optional) |
| 3. Location | Postcode, then choose a town from the nearby list | Address line 1, address line 2 (optional), county, country |
| 4. Checks | Read the safeguarding policy; aged 18 or over; no other account; agree to the terms | Right to work in the UK |
| 5. Create account | Email, password, repeat password | |

- Show progress. Let people go back without losing what they entered. Show errors beside each field.
- Validate each step in the browser and **the whole form again on the server**.
- Create the account and profile together. If one fails, do not leave half an account behind.
- In step 3, use the Phase 6 postcode lookup to offer nearby towns. Save the chosen place's `geoname_id` and the postcode's position. If the lookup fails, let the person type their town and continue.
- Keep the postcode and address private. Other users may only ever see the town.
- **Never save the password in browser storage.** The **[co-uk]** form wrote the whole form there, including the password and address. Hold the form in memory only.
- Never put personal details in a URL.

Build the postcode lookup function from Phase 6 here if you need it first.

**Done when:** Playwright signs up one parent and one tutor from start to finish, and the form works by keyboard and at 375px wide.

## Phase 6: Nearby places search

A signed-in page at `/places`. Someone enters a full or partial postcode and sees towns and villages within 15 miles, closest first.

| They enter | What happens |
|---|---|
| `M20 2RN` or `m202rn` | Find the full postcode in `postcodes`. If it is not there, use its district and say the result is approximate |
| `M20` | Use the district in `postcode_districts` |
| `M20 2` or `M20 2R` | Use the average position of the postcodes that start with it |
| `SW1` | Not a district itself, so use the average position of the districts that start with it (`SW1A`, `SW1E` and so on) |
| `M` | Ask for more of the postcode |
| Anything else | Explain what a valid postcode looks like |

- Always check for an exact district first, so `M2` means the district M2, not everything starting with M2.
- With no space, `M202` could mean `M20 2` or the start of district `M2` with `02`. Treat it as `M20 2`, as no postcode sector has two digits.
- Search with `ST_DWithin` at 24,140 metres. Order by distance, show active places only and return at most 50.
- Show each place's label, county and distance in miles to one decimal place.
- Include loading, empty and error states.
- Allow 30 searches a minute per user. Use only our own database, with no outside postcode service.
- Keep the lookup in one server module, so sign-up and future tutor searches share it.

**Done when:** tests cover every row in the table above plus the 15-mile boundary, and signed-out visitors cannot use the page or its endpoint.

## Phase 7: Railway and Cloudflare deployment

Two Railway environments: `staging` and `production`. Pushing to the `staging` branch deploys staging. Pushing to `main` deploys production.

- `.railway/railway.ts` defines a PostGIS database with a volume, and the web service, both in Railway's European region. Do not use `railway.json` or `railway.toml`, which are deprecated.
- `/api/health` checks that the app can reach the database.
- The web service's pre-deploy command runs `db:migrate` and then `db:seed`.
- `ship:staging` and `ship:production` run, in order: bucket setup, `railway config plan`, `railway config apply --yes`, `railway up --ci`. Name the environment in every command.
- **Never add `--confirm-destructive`.** If a change would delete something, the deploy must stop.
- `geonames:staging` and `geonames:production` run the import inside the deployed web service, for example with `railway ssh`. Make sure the scripts and `tsx` are available there.
- `verify.yml` runs `check` and `build` on pull requests, with a PostGIS service for the tests. `ship.yml` runs the same checks before deploying. Use a separate Railway token for each environment.
- `setup-buckets.ts` creates `tutorseekers-{env}-photos` and `tutorseekers-{env}-recordings` if missing, in the EU jurisdiction, and applies a 7-day expiry to the `lessons/` prefix in recordings. Use Cloudflare's own API or CLI, **not an AWS SDK**. It must never delete a bucket or file.
- Hide staging from search engines and put it behind a password.
- Write `docs/deployment.md`: one-time setup, every secret and where it goes, normal releases, reloading GeoNames, rolling back, and backing up and restoring the database.

Do not deploy anything yourself. Give me the exact steps for the first staging deploy, then help me fix anything that fails.

**Done when:** the workflows and configuration pass whatever checks can run without my accounts, and I have the steps.

## Phase 8: Final review

- Review the whole project against this plan and list anything missing.
- Check every page and action for missing login or role checks.
- Check for secrets in the repo and its history, and for any AWS package.
- Test setup from a clean clone using only the README.
- List known limitations and suggest what to build next.

---

## Security rules for every phase

- Keep secrets in environment variables. Commit only `.env.example`, without values.
- Validate all input on the server.
- Never log passwords, tokens, full postcodes or addresses. The old **[ecs]** backend printed passwords and reset codes to its logs; do not copy that.
- Use only made-up people in seeds, tests and staging.

## Not in this build

Tutor profiles and vetting, student accounts, bookings, payments, messaging, file uploads, live lessons, recordings, ID checks, and countries other than the UK. Do not build these, but avoid choices that would block them.

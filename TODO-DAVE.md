# Things only Dave can do

Each needs an account, a payment, a decision or a real person. The site runs on
your computer without any of them.

## Before staging works

`docs/deployment.md` has every command and setting. In order:

- [ ] **Resend:** create an account, add your domain, create two API keys
      (step 1).
- [ ] **Cloudflare:** turn on R2 and create an API token (step 2).
- [ ] **Railway:** create the project, the `staging` environment and its address
      (step 3).
- [ ] **Railway settings:** fill in the five staging values (step 4).
- [ ] **Google sign-in:** create the Google client and add its two values to
      Railway. Until then the Google buttons say they are not available yet.
- [ ] **Photos and videos:** create a Cloudflare token for the photo bucket and
      add three values to Railway (step 2, part 4, then step 4). Until then the
      site says photos, videos and certificates cannot be added yet.
- [ ] **GitHub secrets:** add `RAILWAY_TOKEN_STAGING`, `CLOUDFLARE_ACCOUNT_ID`
      and `CLOUDFLARE_API_TOKEN` (step 5).
- [ ] **First deploy:** re-run the latest **Ship** run on `staging`, then follow
      the four checks in step 6. If a step fails, send me its log.

Until the secrets exist, the deploy skips itself and the checks still run.

## Check soon

- [ ] **Made-up secrets:** in Railway, look at `BETTER_AUTH_SECRET` in **web >
      Variables** and `POSTGRES_PASSWORD` in **database > Variables**. Each should
      be long random text. If either is literally `secret(48)`, tell me before
      changing it: Railway's guide now writes that setting in a different way.

## Before real people use it

- [ ] **Legal pages:** the four pages under `/company/legal` use the wording from
      the original site, and say on the page that they are drafts. Have a
      solicitor or adviser check them against what this site does. Only then
      remove the draft notice.
- [ ] **FAQs:** the answers at `/company/faq` come from the original site. Check
      them, especially the 48-hour, 50% cancellation fee, against the terms and
      what the site does.
- [ ] **Google in the privacy policy:** it does not yet say that people can sign in
      with Google, or that we receive their name and email address.
- [ ] **Photos and videos in the privacy policy:** it does not yet say that we
      keep people's profile photos and videos, tutors' certificates, or
      their holiday and illness dates and notes. Illness is health information,
      which has stricter rules.
- [ ] **DBS certificates:** these are criminal record checks, which have stricter
      rules than other personal details. The privacy policy does not mention
      them yet. Decide how long to keep them: the DBS says usually no more than
      six months. We keep them until the tutor deletes them. Ask your adviser
      about this before real tutors add any.
- [ ] **Admins:** anyone you make an admin can open every tutor's certificates,
      DBS certificates included. Only choose people you trust with that.
- [ ] **Public profiles in the privacy policy:** it does not yet say that anyone
      can see a tutor's profile, that tutors can see a parent's or student's, or
      that both show when the person was last online.
- [ ] **Visits and favourites in the privacy policy:** it does not yet say that
      tutors can see which parents, students and tutors looked at their profile,
      and which families saved them. Families are not told on the site either.
      Decide whether they should be.
- [ ] **Tutor search in the privacy policy:** it does not yet say that anyone,
      signed in or not, can find tutors by subject, price, gender, country and
      how near their town is.
- [ ] **Messages and safeguarding:** tutors and students can now write to each
      other. Admins cannot read messages, there is no report button, and once
      both people delete a conversation it is gone for good. Decide with your
      adviser whether to keep deleted messages for a time, and who may read
      them. The privacy policy does not mention messages yet.
- [ ] **Data protection:** the site stores names, addresses and postcodes. Check
      whether you must register with the ICO:
      https://ico.org.uk/for-organisations/data-protection-fee/
- [ ] **How long you keep data:** decide how long to keep closed or unverified
      accounts, and say so in the privacy policy. Nothing is deleted
      automatically yet.
- [ ] **Backups:** turn on Railway's daily and weekly backups for production, and
      practise one restore on staging.
- [ ] **Production:** follow step 7. Pushing to `main` does nothing until you add
      `RAILWAY_TOKEN_PRODUCTION`.

## Worth knowing

- [ ] This GitHub repository is **public**, so anyone can read the code and the
      plan. There are no secrets in it. To make it private: **Settings > General > Danger Zone > Change repository visibility**.

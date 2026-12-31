# Domain names (DNS)

`tutorseekers.com` is registered with IONOS, which also holds its DNS records.

| Address                            | Goes to                                                           |
| ---------------------------------- | ----------------------------------------------------------------- |
| `https://www.tutorseekers.com`     | Production, on Railway                                            |
| `https://staging.tutorseekers.com` | Staging, on Railway                                               |
| `tutorseekers.com`                 | Forwarded by IONOS to the `www` address                           |
| Any `http://` address              | Changed to `https://` by Railway, or by IONOS for the bare domain |

## Records to leave alone

These run your email. Changing or deleting one can stop email arriving, or stop
the site sending it.

| Type  | Host name                                                            | What it does                     |
| ----- | -------------------------------------------------------------------- | -------------------------------- |
| MX    | `@` (two records)                                                    | Delivers email to IONOS          |
| TXT   | `@`, starting `v=spf1`                                               | Lets IONOS send your email       |
| CNAME | `s1-ionos._domainkey`, `s2-ionos._domainkey`, `s42582890._domainkey` | Signs email sent from IONOS      |
| CNAME | `autodiscover`                                                       | Sets up email apps               |
| TXT   | `_dmarc`                                                             | Email rules for the whole domain |
| TXT   | `resend._domainkey`                                                  | Signs email the site sends       |
| MX    | `send`                                                               | Returns failed email to Resend   |
| TXT   | `send`                                                               | Lets Resend send email           |

`_domainconnect` and `_dep_ws_mutex` belong to IONOS. Leave those too.

## Before you start

- Run the commands from the repository folder, signed in with `railway login`.
- Check you are linked to the right project. This opens it in your browser, and
  you should see **database** and **web**:

```bash
railway open
```

- To edit records in IONOS, open **Domains & SSL**, choose `tutorseekers.com`,
  then its **DNS** tab.

## Staging

### 1. Add the domain in Railway

```bash
railway domain staging.tutorseekers.com --service web --environment staging
```

Railway shows the records to create. Keep that window open.

### 2. Add the records in IONOS

| Type  | Host name                                                 | Value                     |
| ----- | --------------------------------------------------------- | ------------------------- |
| CNAME | `staging`                                                 | The address Railway shows |
| TXT   | The name Railway shows, such as `_railway-verify.staging` | The code Railway shows    |

- Copy the values exactly. If Railway shows something different from this table,
  follow Railway.
- Leave `.tutorseekers.com` off the host name, because IONOS adds it.

### 3. Wait for Railway to accept it

This often takes minutes, but can take up to 72 hours. Until then the address may
show "Not Found".

```bash
railway domain status staging.tutorseekers.com --service web --environment staging
```

### 4. Tell the site its new address

In Railway, switch to **staging**, open **web > Variables**, and set `APP_URL` to
`https://staging.tutorseekers.com`, with no slash at the end. Click **Deploy**.

Do this only after step 3. The site uses `APP_URL` for the links in emails, and
only accepts sign-ins from that address, so use the new address from now on.

### 5. Check it

1. Open https://staging.tutorseekers.com. It should ask for the staging password.
2. Sign in, or sign up with a made-up person. The link in the email should start
   with the new address.
3. Check that `http` changes to `https`. The answer should be `301` or `308`,
   with a `location` starting `https://`:

```bash
curl -I http://staging.tutorseekers.com
```

## Production

Wait until the legal pages are approved. Production has no password, so anyone
who finds it can sign up.

### 1. Set up production

Follow step 7 in [deployment.md](deployment.md) to create the production services
and settings.

### 2. Add the domain

```bash
railway domain www.tutorseekers.com --service web --environment production
```

Add the records in IONOS as for staging, with `www` as the CNAME's host name.
Then wait for Railway to accept it:

```bash
railway domain status www.tutorseekers.com --service web --environment production
```

### 3. Set the address

In Railway, switch to **production**, open **web > Variables**, and set `APP_URL`
to `https://www.tutorseekers.com`. Click **Deploy** if it offers to.

### 4. Forward the bare domain

Do this once `https://www.tutorseekers.com` works. IONOS cannot use a CNAME for
the bare domain, so it forwards visitors instead.

1. In IONOS, open **Domains & SSL**, choose `tutorseekers.com`, and find the
   option to forward or redirect the domain.
2. Forward it to `https://www.tutorseekers.com` as a permanent (301) redirect.
   Do not use a "frame" redirect.
3. Forward only the bare domain. If IONOS offers to include `www`, say no: that
   would replace the record pointing to Railway.
4. Go back to the DNS tab. The two `@` records of type A and AAAA may have
   changed. The email records in "Records to leave alone" must still be there.

### 5. Check it

Each of these should end up at `https://www.tutorseekers.com`:

```bash
curl -IL http://www.tutorseekers.com
```

```bash
curl -IL http://tutorseekers.com
```

```bash
curl -IL https://tutorseekers.com
```

If only the last one fails with a certificate error, the bare domain needs an SSL
certificate in IONOS, under **Domains & SSL**.

Then send an email to an address at `tutorseekers.com`, to check it still arrives.

## If something is wrong

| What you see                         | What to do                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------ |
| "Not Found" from Railway             | Run the `railway domain status` command above, and check both records in IONOS |
| A certificate warning                | Wait an hour after Railway accepts the domain, then try again                  |
| Sign-in fails, but the page opens    | `APP_URL` does not match the address in your browser                           |
| Links in emails open the old address | `APP_URL` was changed but not deployed                                         |
| An IONOS page appears                | The CNAME is missing, or IONOS is forwarding that address                      |
| Email stops arriving                 | Compare the DNS tab with "Records to leave alone"                              |

To see what the rest of the internet sees:

```bash
nslookup staging.tutorseekers.com
```

## Good to know

- Domains are added with the commands above, not in `.railway/railway.ts`, because
  Railway does not support that. Deploys leave them alone.
- If the DNS ever moves to Cloudflare, set the site's records to **DNS only** (a
  grey cloud). Otherwise all visitors seem to share one address, and so share the
  same sign-in limits.

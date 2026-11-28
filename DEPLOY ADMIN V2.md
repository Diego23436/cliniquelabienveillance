# Deploy the new admin panel (Admin V2)

Read each step fully before you run it. Run the steps in this order.
The order matters: the database is updated first, and the old site still works with the new database.

---

## Step 1 — Put the new code in your repo

**Where:** your PC, in Git Bash.

**Why:** this copies the new files into your project. It also removes the old admin files
(Git cannot know about deleted files from a simple copy).

Before this step, unzip `Clinique Admin V2.zip` into your `Downloads` folder.
You should then have `Downloads/Clinique Admin V2/clinique-bienveillance`.

```bash
cd ~/Desktop/clinique-bienveillance && \
git checkout main && \
git pull && \
git checkout -b admin-v2 && \
git rm -q "functions/api/events.js" "functions/api/announcements.js" "functions/api/team.js" "functions/api/gallery.js" "functions/api/contacts.js" "functions/api/_public.js" ':(literal)functions/api/admin/[[path]].js' "functions/api/admin/_auth.js" "functions/api/admin/session.js" "functions/api/admin/uploads.js" "functions/api/admin/video-upload.js" "src/pages/Admin/Admin.jsx" "src/pages/Admin/Admin.css" "src/lib/api.js" && \
cp -r ~/Downloads/"Clinique Admin V2"/clinique-bienveillance/. . && \
npm run build && \
git add -A && \
git status
```

You should see the build finish with no error, and a list of new and changed files.

---

## Step 2 — Log in to Cloudflare from your PC

**Where:** your PC, in Git Bash, in the project folder.

**Why:** the next steps change the D1 database. Wrangler (the Cloudflare command tool) is not logged in on your PC yet.
A browser window opens; accept the access.

```bash
cd ~/Desktop/clinique-bienveillance && \
npx wrangler login && \
npx wrangler whoami && \
npx wrangler d1 list
```

Check that `clinique-content` is in the list.

---

## Step 3 — Back up the database

**Where:** your PC, in Git Bash, in the project folder.

**Why:** if anything goes wrong, you can restore this file. `.gitignore` keeps it out of Git.

```bash
cd ~/Desktop/clinique-bienveillance && \
npx wrangler d1 export clinique-content --remote --output=backup-before-admin-v2.sql && \
ls -lh backup-before-admin-v2.sql
```

---

## Step 4 — Update the database (migration 0008)

**Where:** your PC, in Git Bash, in the project folder.

**Why:** this adds the new tables (admin accounts, sites, phones, settings, departments,
insurances, history) and fills them with what the site shows today. It also fixes the broken
image paths (team photos 4 to 8, gallery `img2` / `img3`) and brings back the 4 gallery videos.

Run it **only once**. A second run fails on the `ALTER TABLE` lines.

```bash
cd ~/Desktop/clinique-bienveillance && \
npx wrangler d1 execute clinique-content --remote --file=migrations/0008_admin_v2.sql && \
npx wrangler d1 execute clinique-content --remote --command "SELECT COUNT(*) AS sites FROM sites; SELECT COUNT(*) AS events FROM events; SELECT COUNT(*) AS settings FROM settings;"
```

You should see 2 sites, 4 events and 22 settings.

---

## Step 5 — Create the admin accounts

**Where:** your PC, in Git Bash, in the project folder.

**Why:** the new admin uses an e-mail and a password. The script asks for the e-mail, the name
and the password. It writes `create-admin.sql`, the command sends it to D1, and the file is deleted
(it contains the password hash).

Run this block once for the owner, then once again for yourself.

```bash
cd ~/Desktop/clinique-bienveillance && \
node scripts/create-admin.mjs && \
npx wrangler d1 execute clinique-content --remote --file=create-admin.sql && \
rm create-admin.sql
```

The password needs at least 10 characters, with letters and numbers.
The same block also resets a forgotten password (same e-mail, new password).

---

## Step 6 — Remove Cloudflare Access from /admin

**Where:** web browser, Cloudflare dashboard → **Zero Trust** → **Access** → **Applications**.

**Why:** Access still sits in front of `/admin` and `/api/admin`. It would block the new login page.
The new admin has its own login, so Access is not needed anymore.

1. Open the application that covers `cliniquelabienveillance.com/admin` (and `/api/admin`, if it is a separate one).
2. Click **Delete** for each of them.

The old admin code is removed in Step 1, so nothing is left open.

---

## Step 7 — Check the Pages settings

**Where:** web browser, Cloudflare dashboard → **Workers & Pages** → your Pages project → **Settings**.

**Why:** the new code needs the two bindings (links from the site code to D1 and R2). The old variables are no longer used.

1. **Bindings** (Production): check `DB` → D1 `clinique-content`, and `BUCKET` → R2 `clinique-media`.
   If `BUCKET` is missing, add it, or photo upload will not work.
2. **Variables and Secrets**: you can delete `ADMIN_API_ENABLED`, `CF_ACCESS_TEAM_DOMAIN`,
   `CF_ACCESS_AUDIENCE`, `CF_ACCESS_ALLOWED_EMAIL`, `CF_ACCOUNT_ID`, `CF_STREAM_API_TOKEN`.
3. **Build**: build command `npm run build`, output folder `dist`.

---

## Step 8 — Deploy

**Where:** your PC, in Git Bash, in the project folder.

**Why:** Pages deploys when `main` changes on GitHub. A new deploy starts by itself.

```bash
cd ~/Desktop/clinique-bienveillance && \
git add -A && \
git commit -m "New admin panel with login, content sync and fixes" && \
git checkout main && \
git merge admin-v2 && \
git push origin main && \
git push origin admin-v2
```

Wait for the deploy to finish in the Pages dashboard (**Deployments** tab).

---

## Step 9 — Test

**Where:** web browser.

1. Open `https://cliniquelabienveillance.com/api/site`. You should see JSON with `"configured":true`.
2. Open `https://cliniquelabienveillance.com/admin` and log in.
3. In **Actualités**, edit one item, change one word, click **Enregistrer**.
4. Open the home page in a private window. The change should be there.
5. In **Équipe**, upload a photo for one member. Check the team page.
6. In **Comptes et sécurité**, change the password of your test account.
7. Undo your test changes.

---

## Step 10 — Make `www` work

**Where:** web browser, Pages project → **Custom domains** → **Set up a custom domain**.

**Why:** `www.cliniquelabienveillance.com` does not exist today. But `robots.txt`, the sitemap and
the canonical tags (the address Google is told to use) all point to `www`, so Google gets dead links.

Add `www.cliniquelabienveillance.com`. Cloudflare creates the DNS record for you.

---

## If something goes wrong

- **Code**: on your PC, run `git revert HEAD && git push origin main`. Pages deploys the old version.
- **Database**: D1 keeps recent history (Time Travel: 7 days on the free plan, 30 days on paid plans). On your PC, run
  `npx wrangler d1 time-travel restore clinique-content --timestamp=2026-11-24T12:00:00Z`
  with a time just before Step 4 (UTC time).
  You also have `backup-before-admin-v2.sql` from Step 3.

## What changed for visitors

- The home strip shows each site's own numbers again (before, all 3 blocks showed the same 2 numbers).
- The 4 gallery videos are back. The broken photos (`img2`, `img3`) are fixed.
- Team members without a real photo show their initials, not a broken image.
- If the owner hides or deletes all news, the carousel is hidden. Before, the site showed the old built-in news again.
- The "Développeur site" WhatsApp line is no longer in the footer. If you want it back, add it as a phone in **Sites et téléphones**.

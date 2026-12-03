# Deploying MCMS to DirectAdmin + MySQL, with GitHub Actions

Target: **https://mosque.infinicodex.com** on the host `uranium.da.hostns.io`
(DirectAdmin, LiteSpeed). Repo: `Mhm-Nimshan/mcms`.

## How it fits together



```
git push main ──► GitHub Actions
                   ├─ ci.yml      build · apply migrations to a throwaway MySQL ·
                   │              boot the real bundle · test login/UI/API
                   └─ deploy.yml  upload that same verified bundle over FTPS
                                   │
                                   ▼
        DirectAdmin ► Node.js app (one process, one domain)
                        /api/v1/**   NestJS API ─┐
                        everything else  Next.js UI ─┴─► MySQL  infinic1_mosque
```

- **One Node app serves both** the UI and the API (`deploy/server.js`), so there is no
  CORS, no second subdomain, and the login cookies are first-party.
- **`node_modules` is not uploaded.** The host runs `npm install` itself (Prisma ships a
  platform-specific engine; thousands of small files over FTP are slow). The bundle pins
  the *exact* versions the build used, so the server can't drift from what was tested.
- **Migrations run on the server at start-up** (`RUN_MIGRATIONS=true`), because GitHub's
  runners can't reach a MySQL that only listens on `localhost`.

> **What I could and couldn't verify.** From outside I confirmed: the host is DirectAdmin
> (not cPanel); the FTP login works and shows the account rooted at the `mosque` web root;
> the FTP service offers TLS but with an incomplete certificate chain (see step 6); and the
> migrations plus the complete deploy bundle (migrate → seed → UI + API on one port → login)
> run correctly against MySQL 8, on Windows and in a Linux container like GitHub's runners.
> I have **not** completed an authenticated FTPS *upload* (that first happens in your first
> Actions run), and I **cannot log in to your DirectAdmin**, so the menu names below
> (especially *Setup Node.js App*) are CloudLinux's standard Node.js Selector labels and may
> differ slightly on your panel.

---

## Part 1 — One-time setup

### 1. Check the host can run Node.js  *(2 minutes — do this first)*

Log in to DirectAdmin (`https://uranium.da.hostns.io:2222`). Look for **Extra Features →
Setup Node.js App** (also called *Node.js Selector*).

- **Present** → continue.
- **Missing** → this plan cannot run a NestJS/Next.js app. Ask the host to enable
  CloudLinux Node.js Selector for your account, or move to a VPS. Nothing else in this guide
  will work without it.

Also note the MySQL/MariaDB version under **MySQL Management** (MySQL ≥ 5.7 or MariaDB ≥ 10.4 is fine).

### 2. Create the app folders (outside the public web root)

DirectAdmin → **File Manager**, in your home directory (`/home/infinic1`), create:

| Folder | Purpose |
|---|---|
| `mosque-app` | The application (code is deployed here) |
| `mosque-uploads` | Uploaded documents (NIC copies, medical reports…) — must survive deploys |

Keeping both **outside** `domains/…/public_html` means the web server can never serve your
source, config or uploaded documents as plain files.

### 3. Create a dedicated FTP account for deployments

The FTP account you already have (the one rooted at `public_html/mosque`) is locked to the *public* web
root, which is the wrong place for application code. Create a new one:

DirectAdmin → **Account Manager → FTP Management → Create FTP Account**

- Username: `mosquedeploy`  → login becomes `mosquedeploy@infinicodex.com`
- Password: generate a strong one and keep it in a password manager
- Path: `/home/infinic1/mosque-app`

Once the site is live (step 9), **delete that old account** — it is no longer needed.

### 4. Remove the placeholder page

File Manager → `domains/infinicodex.com/public_html/mosque/` → delete **`index.html`** (the
"This is a placeholder for the subdomain" page). Leave `cgi-bin`. Left in place, the
placeholder can be served instead of the application.

### 5. Generate the production secrets

On your computer, in the repo:

```powershell
node scripts/generate-secrets.mjs
```

It prints fresh random values and writes nothing to disk. Copy the output into a password
manager now.

> ⚠️ **Back up `ENCRYPTION_KEYS_JSON` and `BLIND_INDEX_SECRET`.** NIC numbers, phone numbers,
> incomes and medical notes are encrypted with them. If they are lost or regenerated, the
> existing data **cannot be decrypted** and duplicate-detection stops working. Generate them
> once, never again.

### 6. Add the GitHub secrets and variable

Repo → **Settings → Secrets and variables → Actions**, or with the GitHub CLI:

```powershell
gh secret set FTP_SERVER   --body "uranium.da.hostns.io"
gh secret set FTP_USERNAME --body "mosquedeploy@infinicodex.com"
gh secret set FTP_PASSWORD            # prompts — paste the FTP password
gh variable set FTP_SERVER_DIR --body "/"
```

- `FTP_SERVER` must be **`uranium.da.hostns.io`** (the name on the server's TLS certificate),
  not `ftp.infinicodex.com`.
- `FTP_SERVER_DIR` is `/` because the FTP account is already rooted at `mosque-app`.
  It must start and end with `/`.
- **`FTP_SECURITY` — optional, defaults to `loose`.** I tested the host's FTPS: the connection is
  encrypted, but the server sends **only its own certificate, without the Let's Encrypt
  intermediate** (the DirectAdmin panel on port 2222 sends the full chain; the FTP service
  on port 21 doesn't). Strict verification therefore fails for every client, including
  GitHub Actions. `loose` still **encrypts** the upload (passwords and files can't be read
  off the wire) but doesn't **authenticate the server**, so an attacker who could
  actively intercept GitHub→host traffic could impersonate it. That is a small risk, but
  it is the weaker setting, so the deploy log prints a warning every time it is in use.  
  **Best fix:** ask the host to include the intermediate certificate in the FTP service's
  TLS chain, then set the repository variable `FTP_SECURITY` to `strict`.
  Setting it to `strict` before the host fixes the chain makes the FTP step fail with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`.

Never put these values in the repository or in a workflow file.

### 7. First deployment (uploads the files)

```powershell
git add -A
git commit -m "Move to MySQL; add CI/CD for DirectAdmin"
git push origin main
```

Watch **GitHub → Actions → Deploy to production**. `verify` (≈ 6–8 min) builds and tests;
`deploy` then uploads ≈ 750 files over FTPS (the first upload is the slow one; later ones send
only changed files). The final *Smoke-test the live site* step is skipped until step 10.

> The very first run will not make the site live yet — the Node app doesn't exist on the host
> until the next step. That is expected.

### 8. Create the Node.js app in DirectAdmin

**Extra Features → Setup Node.js App → Create Application**

| Field | Value |
|---|---|
| Node.js version | **22** (20 also works; must be ≥ 20.9) |
| Application mode | Production |
| Application root | `mosque-app` |
| Application URL | `mosque.infinicodex.com` (the domain root, no sub-path) |
| Application startup file | `server.js` |

**Add these environment variables** (before the first start):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `mysql://infinic1_mosque:<DB_PASSWORD>@localhost:3306/infinic1_mosque?connection_limit=5` |
| `WEB_ORIGIN` | `https://mosque.infinicodex.com` |
| `UPLOAD_DIR` | `/home/infinic1/mosque-uploads` |
| `COOKIE_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEYS_JSON`, `ENCRYPTION_ACTIVE_KEY_VERSION`, `BLIND_INDEX_SECRET` | the output of step 5 |
| `RUN_MIGRATIONS` | `true` — creates/updates the tables on every start |
| `RUN_SEED` | `true` — **first start only**, see below |
| `SEED_MOSQUE_NAME` | your mosque's name |
| `SEED_ADMIN_EMAIL` | the first admin's email |
| `SEED_ADMIN_PASSWORD` | a strong password, ≥ 12 characters (**not** `Password123!`) |
| `SEED_ADMIN_NAME` | optional, e.g. `Mosque Administrator` |
| `SEED_GN_DIVISIONS` | optional — your Grama Niladhari divisions, format below |

`SEED_GN_DIVISIONS` is a `;`-separated list of `Name|DS Division|District`. The
family-registration form needs at least one, and there is no screen to add more later:

```
Gonawala|Kelaniya|Gampaha;Saliyapura|Anuradhapura|Anuradhapura
```

Notes on `DATABASE_URL`: replace `<DB_PASSWORD>` with the password of the `infinic1_mosque`
database user. If it contains `@ : / ? # %`, URL-encode those characters. If `localhost`
gives a connection error, use `127.0.0.1`. `connection_limit=5` keeps you under the host's
per-user MySQL connection cap.

Then click, in order: **Run NPM Install** (a few minutes: it installs ≈ 290 packages and
generates the Prisma client) → **Restart**.

### 9. Confirm it is live

1. Open **https://mosque.infinicodex.com/api/v1/health** → `{"status":"ok"}`  
   (this proves Node, the environment variables, the migrations and the database all work).
2. Open **https://mosque.infinicodex.com/** → login page. Sign in with `SEED_ADMIN_EMAIL` /
   `SEED_ADMIN_PASSWORD`.

**Immediately afterwards, remove `RUN_SEED` and every `SEED_*` variable** and restart — they
hold the admin password. (The seed is idempotent and never overwrites an existing admin's
password, so leaving it would be harmless, but there is no reason to keep a password in an
environment variable.) To reset a forgotten admin password later, set `RUN_SEED=true`,
`SEED_ADMIN_EMAIL`, a new `SEED_ADMIN_PASSWORD` and `SEED_RESET_ADMIN_PASSWORD=true`, restart
once, then remove them again.

If the site doesn't come up, go to **Troubleshooting** below.

### 10. Switch on the automatic post-deploy check

```powershell
gh variable set SITE_URL --body "https://mosque.infinicodex.com"
```

From now on every deploy ends by calling `/api/v1/health` and `/login` on the live site, and
the run fails if they don't answer.

### 11. Security clean-up

- **Rotate the passwords that were shared in chat**: the old FTP account (delete it, step 3)
  and the MySQL password for `infinic1_mosque` (DirectAdmin → MySQL Management → change the
  password, then update `DATABASE_URL` in the Node.js app and restart).
- Never run the demo seed (`prisma:seed`) against the live database — it creates
  `admin@mcms.local` & co. with the publicly documented password `Password123!`.
- Turn on DirectAdmin backups (**Account Manager → Create/Restore Backups**). They include
  the database and `mosque-uploads`. Back up the secrets from step 5 separately.

**You are live.** 🎉

---

## Part 2 — Day to day

### Releasing a change

```
git push origin main     →  Actions: verify → upload → restart → health check
```

A pull request runs `ci.yml` only (build + tests, no deploy). The app restarts automatically
when the last step of the deploy touches `tmp/restart.txt`. If a restart ever doesn't happen,
press **Restart** in *Setup Node.js App*.

### When a release adds or upgrades a dependency

`node_modules` lives on the host and is only refreshed when you press it. If a release
changes `pnpm-lock.yaml` or any `package.json`, after the deploy go to *Setup Node.js App*
and click **Run NPM Install**, then **Restart**. If you forget, the log says exactly that:
`[startup] Dependencies are not installed: … Run NPM Install`.

### Changing the database

```powershell
docker compose up -d mysql
pnpm --filter @mcms/api exec prisma migrate dev --name describe_the_change
git add apps/api/prisma && git commit && git push
```

The new migration is applied automatically the next time the app starts on the host.
Migrations only go forward. **Take a DirectAdmin backup before deploying anything destructive**
(dropping/renaming columns or tables).

### Rolling back

`git revert <commit>` and push — the pipeline redeploys the previous code. This does not undo
database migrations; restore the backup if a migration must be reversed.

---

## Part 3 — Local development on MySQL

The project now uses MySQL everywhere (Postgres is gone). One-time switch for an existing checkout:

1. **Stop** `pnpm dev` (on Windows a running API locks Prisma's engine file).
2. `docker compose up -d mysql` — MySQL on `localhost:3307`, Adminer on `:8081`.
3. In `apps/api/.env` set  
   `DATABASE_URL="mysql://root:mcms_root_dev_password@localhost:3307/mcms"`
4. ```powershell
   pnpm --filter @mcms/shared run build
   pnpm --filter @mcms/api exec prisma generate
   pnpm --filter @mcms/api exec prisma migrate deploy
   pnpm --filter @mcms/api run prisma:seed      # demo data, local only
   pnpm dev
   ```

The old Postgres container and its demo data are no longer used and can be removed.

---

## Troubleshooting

Where to look first: the Node.js app's log in DirectAdmin (*Setup Node.js App*, or `stderr.log`
in `mosque-app`), and the *Actions* run for deploy problems.

| Symptom | Cause / fix |
|---|---|
| Actions: FTP step fails with `unable to verify the first certificate` / `UNABLE_TO_VERIFY_LEAF_SIGNATURE` | You (or a variable) set `FTP_SECURITY=strict` while the host's FTP service still sends an incomplete certificate chain. Delete the variable (default `loose`) until the host fixes the chain. |
| Actions: FTP step fails with a **hostname mismatch** error | `FTP_SERVER` must be `uranium.da.hostns.io`, not `ftp.infinicodex.com`. |
| Actions: FTP step can't connect / times out | Confirm the account and password in DirectAdmin; the host must allow FTP (port 21) from GitHub's runners. |
| Site still shows "This is a placeholder…" | Step 4: delete `index.html` from the web root. |
| Log: `Invalid environment configuration: …` | A required variable is missing or too short — the message lists each one. |
| Log: `Dependencies are not installed: …` | Click **Run NPM Install**, then **Restart**. |
| Log: `prisma migrate deploy failed` / `P1001` / `Access denied` | Wrong `DATABASE_URL` (user, password, name), or try `127.0.0.1` instead of `localhost`. |
| `/api/v1/health` → 503 | The app is up but can't reach MySQL — same checks as above. |
| 500/503 page from the web server, nothing in the log | The app didn't start: confirm startup file is `server.js`, Node ≥ 20.9, and that **Run NPM Install** finished. |
| Login succeeds but you bounce back to `/login` | `WEB_ORIGIN` must be exactly `https://mosque.infinicodex.com`, and the site must be served over HTTPS (auth cookies are `Secure`). |
| Uploaded documents disappear after a deploy | `UPLOAD_DIR` must point outside the app folder: `/home/infinic1/mosque-uploads`. |
| Everyone was signed out after a release | Expected if `JWT_*`/`COOKIE_SECRET` changed; harmless. |
| Existing records show garbled/blank NIC or phone | `ENCRYPTION_KEYS_JSON` / `BLIND_INDEX_SECRET` differ from the ones the data was written with. Restore the originals from your backup. |

### Known limitations worth knowing

- There is **no admin screen for users or GN divisions** — they are created through the API
  (`POST /api/v1/users`, `POST /api/v1/gn-divisions`) or via `SEED_GN_DIVISIONS` on first start.
  The family-registration form needs at least one GN division to exist.
- Concurrent writes to the *very first* receipt/registration number of a new year could in
  theory collide on MySQL (Prisma emulates upsert there). A single retry resolves it; it is
  not a realistic concern at mosque scale.

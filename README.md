# Family Savings

A shared savings tracker for the family. Everyone signs in to see the balance,
who contributed what, and where withdrawals went. Admins record money in/out
and manage accounts.

**Stack:** Next.js 16 + Tailwind (host on Vercel, free) · Supabase for login + database (free).

## Features
- Email/password login — no public sign-up; admins create accounts
- Overview: family balance, total in/out, per-member totals, recent activity
- Activity: full history grouped by month, filter by money in/out or by member
- Admins: add contributions (who paid), record withdrawals (where it went), delete mistakes
- Members page: add people, make/remove admins, reset passwords, deactivate (keeps history)
- Guard rails in the database: only admins can change money; there's always at least one admin
- Account page: anyone can change their name, email and password
- Audit log: every money change, admin action and account change — who, what, when.
  Everyone can read it; nobody (not even admins) can edit or delete entries

## 1. Create the Supabase project (5 min)
1. Sign up at https://supabase.com → **New project** (free plan). Save the DB password somewhere.
2. **SQL Editor** → paste all of `supabase/migrations/0001_init.sql` → **Run**.
   Then do the same with `supabase/migrations/0002_audit_log.sql`.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up"
   (admins create accounts in the app). Also turn off "Confirm email".
4. **Authentication → Users → Add user**: create **your own** account (email + password).
   The first account created automatically becomes admin.
5. **Project Settings → API Keys**: copy the URL, the publishable key and the secret key.

## 2. Run it locally (optional)
```bash
cp .env.example .env.local   # fill in the three Supabase values + your currency
npm install
npm run dev                   # http://localhost:3000
```

## 3. Deploy to Vercel (free)
1. Push this folder to a GitHub repo.
2. https://vercel.com → **Add New → Project** → import the repo.
3. Add the environment variables from `.env.example` with your real values.
4. **Deploy.** Share the URL with your siblings and create their accounts on the Members page.

## 4. Keep Supabase awake (free)
Free Supabase projects pause after 7 days with no activity. `.github/workflows/keep-alive.yml`
runs a tiny read-only query every 3 days so that never happens. To switch it on, add two
secrets in GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**:
- `SUPABASE_URL` — same value as `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SECRET_KEY` — same value as in Vercel

Then **Actions → Keep Supabase awake → Run workflow** to test it.

> If the project ever does pause, open the Supabase dashboard and click **Restore** — no data is lost.
> In a public repo, GitHub disables scheduled jobs after 60 days without commits (it emails you;
> re-enable with one click on the Actions tab).

## Local database for development
With Docker running: `npx supabase start` (applies the migration), then put the printed
local URL/keys in `.env.local`. `npx supabase db reset` wipes it back to empty.

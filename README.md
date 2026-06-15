# Health Nexus EHR

Multi-tenant electronic health record system: super-admins approve hospitals, hospital admins manage doctors/lab techs, doctors run consultations, lab techs fulfill test requests.

Stack: TanStack Start (React 19, Vite 7) on Cloudflare Workers, Supabase (Postgres + Auth + Storage), Tailwind CSS v4, shadcn/ui.

---

## Run locally

### 1. Prereqs

- [Bun](https://bun.sh/) (or npm)
- Your own Supabase project — sign up at [supabase.com](https://supabase.com/), create a project.

### 2. Bootstrap your Supabase project

In the Supabase Dashboard → **SQL Editor**, paste and run the entire contents of [`supabase/bootstrap.sql`](./supabase/bootstrap.sql). This creates all tables, enums, RLS policies, triggers, helper functions, and storage buckets (`hospital-documents`, `lab-results`).

### 3. Configure env vars

```bash
cp .env.example .env.local
```

Edit `.env.local`. The publishable key and URL are already filled in for this project; **add your rotated `SUPABASE_SERVICE_ROLE_KEY`** (Supabase Dashboard → Project Settings → API).

`.env.local` is git-ignored — never commit it.

### 4. Configure Supabase Auth URLs

Supabase Dashboard → **Authentication → URL Configuration**, add to the allow-list:

- `http://localhost:3000`
- your Cloudflare deploy URL (e.g. `https://health-nexus.pages.dev`)

### 5. Install & run

```bash
bun install
bun dev
```

Open http://localhost:3000.

### 6. Create the first super-admin

1. Sign up through the app (`/login` → Register).
2. In Supabase SQL Editor:

```sql
insert into public.user_roles (user_id, role)
  select id, 'super_admin' from auth.users where email = 'you@example.com';
update public.profiles set is_active = true where email = 'you@example.com';
```

Refresh the app — admin dashboard now loads.

---

## Deploy to Cloudflare Pages

1. **Connect repo**: Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → pick this repo.
2. **Build settings**: framework preset *None*. Build command `bun run build`. Output directory `dist`.
3. **Env vars** (Settings → Variables and Secrets) — add for both Production and Preview:

   | Name | Type | Value |
   |------|------|-------|
   | `VITE_SUPABASE_URL` | Plain | `https://csyxyfybppgjdoffluhk.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Plain | `sb_publishable_...` |
   | `VITE_SUPABASE_PROJECT_ID` | Plain | `csyxyfybppgjdoffluhk` |
   | `SUPABASE_URL` | Secret | `https://csyxyfybppgjdoffluhk.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | Secret | `sb_publishable_...` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret | your rotated `sb_secret_...` |

4. **Redeploy**. Dashboards should load.

---

## Why two sets of env vars?

- `VITE_*` → inlined into the browser bundle at build time. Required so the client Supabase library can authenticate.
- `SUPABASE_*` → read at runtime by server functions (TanStack `createServerFn`) for privileged DB writes via the service-role key.

The `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS — keep it in encrypted env vars only. Never `VITE_`-prefix it.

---

## Troubleshooting

**Dashboards blank / "service key not connected"** → `SUPABASE_SERVICE_ROLE_KEY` missing from `.env.local` (local) or Cloudflare env (prod). Open browser DevTools → Network → look for a `/_serverFn/...` 500 response; the body says which var is missing.

**Login works but every page says "Account inactive"** → your profile row has `is_active = false` and no `user_roles` row. Either get a super-admin to approve you, or for the first user run the SQL in step 6 above.

**Hospital signup fails** → check that `hospitals` table has the `INSERT` policy for anon and that `is_caller_approved()` exists in your DB. Re-run `supabase/bootstrap.sql` (it's idempotent).

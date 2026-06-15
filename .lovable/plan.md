# Migrate to your own Supabase project

Goal: this remix should run identically to the Lovable preview when you (a) clone the GitHub repo and run it locally, and (b) deploy it to Cloudflare Pages — with all admin / doctor / lab / user dashboards loading.

## 1. Securely collect your rotated keys

I'll trigger a secure secrets prompt to store these three values as runtime secrets (never committed):

- `SUPABASE_URL` = `https://csyxyfybppgjdoffluhk.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY` = your `sb_publishable_...` key
- `SUPABASE_SERVICE_ROLE_KEY` = your **newly rotated** `sb_secret_...` key

Do NOT paste the rotated service-role key in chat — only in the secure prompt.

## 2. Update committed config to point at your project

- `.env` — replace the old `rwiftbanlnvejslxcgri` URL/key with your new URL + publishable key for both `SUPABASE_*` and `VITE_SUPABASE_*` entries. (Publishable keys are safe to commit.)
- `supabase/config.toml` — change `project_id` to `csyxyfybppgjdoffluhk`.
- `.gitignore` — add `.env.local` so local secrets stay off GitHub.
- `README.md` — add a "Run locally" section listing the three env vars and the `.env.local` template.

## 3. Recreate the schema in your new Supabase project

Generate one migration that creates everything the app needs in your empty database:

- enum `app_role` (`super_admin`, `hospital_admin`, `doctor`, `lab_technician`)
- tables: `profiles`, `user_roles`, `hospitals`, `patients`, `consultations`, `lab_tests`, `medical_records`
- functions: `handle_new_user`, `has_role`, `current_hospital_id`, `is_caller_approved`, `update_updated_at_column`
- trigger `on_auth_user_created` on `auth.users`
- all RLS policies + GRANTs
- storage buckets `hospital-documents` and `lab-results` with their policies

You'll review and approve the migration before it runs against your project.

## 4. Configure Supabase Auth

In your Supabase dashboard → Authentication → URL Configuration, add to the allow-list:
- `http://localhost:3000`
- your future Cloudflare URL (e.g. `https://your-app.pages.dev`)
- the Lovable preview URL

## 5. Create the first super_admin

After migration, register a user through the app's signup, then run a one-line SQL in Supabase to grant them `super_admin`. I'll include that SQL in the handoff.

## 6. Local dev workflow

```
git clone <your-repo>
cd <repo>
bun install
cp .env .env.local   # then add SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
bun dev
```

`.env.local` only needs to add `SUPABASE_SERVICE_ROLE_KEY` since the publishable values are already in committed `.env`.

## 7. Cloudflare Pages deploy

Connect the GitHub repo in Cloudflare Pages. In **Settings → Variables and Secrets**, add for Production + Preview:

- Secrets (encrypted): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Build vars (plain): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`

Redeploy. Dashboards should now load.

## Technical notes

- The browser uses `VITE_*` (build-time inlined). The server (serverFns) uses non-prefixed `SUPABASE_*` at runtime. Both sets are required.
- The service-role key bypasses RLS and must only ever live in runtime secrets / Cloudflare encrypted vars — never in `.env` committed to git, never in `VITE_*`.
- DB will start empty: no hospitals, patients, or records carry over from the original remix. You'll re-register your hospital through the normal flow.

Reply "go" and I'll switch to build mode, trigger the secrets prompt, then run the migration and edit the committed files.
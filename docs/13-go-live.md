# Go live — checklist

> The shortest path from this code to a working F.I.V.E. HQ on your phone and computer. About 15 minutes.

Tick these off in order. Each step says exactly where to click. **Deploy & cloud mode** has more detail on any step.

## 0. What you need

- A **GitHub** account with this project in a repo (private if it's your personal version).
- A **Supabase** account (free plan is fine) — supabase.com
- A **Vercel** account (free plan is fine) — vercel.com, sign in with GitHub
- An **Anthropic API key** — console.anthropic.com → API Keys → Create key. Add a few dollars of credit.

## 1. Database (Supabase) — 5 min

1. supabase.com → **New project** → name it `five-hq` → pick a region near you → create. Save the database password.
2. Left menu → **SQL Editor** → **New query** → paste everything in `supabase/migrations/0001_five_hq.sql` → **Run**. You should see "Success".
3. Left menu → **Project Settings → API**. Keep this tab open: you need the **Project URL** and the **anon public** key next.

## 2. Website (Vercel) — 5 min

1. vercel.com → **Add New… → Project** → pick your repo → **Import**.
2. Open **Environment Variables** and add:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your Claude key |
| `NEXT_PUBLIC_OWNER_NAME` | your first name |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |
| `FIVE_TIMEZONE` | e.g. `America/New_York` |

3. **Deploy**. When it finishes, copy your site address (like `https://five-hq-yourname.vercel.app`).

> Never put the Supabase **service_role** key in Vercel.

## 3. Connect logins — 2 min

Supabase → **Authentication → URL Configuration**:
- **Site URL**: your Vercel address
- **Redirect URLs** → add `https://<your-vercel-address>/auth/callback` (and `http://localhost:3000/auth/callback` if you also run it on your computer)

## 4. Sign in — 1 min

Open your site → enter your email → click the link in the email. You land on the **Command Center** with starter categories.

## 5. Load your own categories (optional) — 2 min

If you set up a `vault/` on your computer (your categories, context, tasks, notes):

```bash
npm run vault:sql
```

Open the file it writes (`vault/cloud-seed.sql`), copy everything → Supabase **SQL Editor** → paste → **Run** → refresh the site. Safe to run again later.

## 6. Use it

- **Phone:** open the site in Safari or Chrome → Share → **Add to Home Screen**. Tap the mic and talk to K.I.N.
- **Share:** Settings → Sharing → invite someone by email, pick Personal and/or Business.
- **Claude Code:** keep using `vault/` on your computer; `npm run sync` keeps it and the website in step (needs `.env.sync`, see Deploy).

## If something's off

| Symptom | Fix |
|---|---|
| Sign-in link opens a broken page | Step 3: redirect URL must match your Vercel address exactly, ending in `/auth/callback`. |
| Signed in, but no categories | The SQL in step 1.2 wasn't run before signing in. Run it, delete your user in Supabase → Authentication → Users, sign in again. |
| "Offline mode" chip | `ANTHROPIC_API_KEY` missing or no credit. Add it in Vercel → Settings → Environment Variables, then **Redeploy**. |
| Changed a variable and nothing happened | Vercel only picks up changes on a new deploy: Deployments → ⋯ → **Redeploy**. |

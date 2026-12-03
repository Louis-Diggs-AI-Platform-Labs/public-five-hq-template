# Go live

> From the Deploy button to talking with K.I.N. on your phone: about 5 minutes, no code, no SQL.

## What you need

- A **GitHub** account (free) — where your copy of the code lives.
- A **Vercel** account (free) — sign up at vercel.com *with GitHub*.
- A **Claude API key** — console.anthropic.com → API Keys. **This is the one paid part**: pay-per-use, typically under a few dollars a month on the default model. See **What it costs**.

Supabase (the free database) is created for you during deploy.

## Steps

**1. Click "Deploy with Vercel"** (in the README of the template repo).
Vercel copies the project to your GitHub and asks for a few things:
- **Supabase**: click **Add** / **Create**, accept the free plan. This creates your database and connects it automatically.
- **ANTHROPIC_API_KEY**: paste your Claude key.
- Click **Deploy** and wait about 2 minutes.

**2. Open your new site.** It goes straight to **Setup**:
- **Set up database** → one click.
- **Create your login** → your name, email and a password. No email is sent; this *is* your login.

**3. You're in.** Tap the mic and talk to K.I.N.

**4. On your phone:** open the site → Share → **Add to Home Screen**. Sign in with the same email and password.

**5. Add family or partners (optional):** **Settings → People → Add person**. Choose Personal and/or Business and view-only or edit, then give them the site link and the temporary password shown.

> Do step 2 right after deploying. Until an owner exists, anyone who guesses your site's address could claim it.

## If the Supabase step didn't appear during deploy

1. Vercel → your project → **Storage** → **Create Database** → **Supabase** → free plan → **Connect**.
2. **Deployments** → latest → **⋯ → Redeploy**.
3. Open your site → **Setup**.

## If you already have a Supabase project

Add these in Vercel → **Settings → Environment Variables**, then redeploy:

| Name | Where to find it (Supabase → Project Settings → API Keys / Data API) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`) | Publishable key (or legacy anon key) |
| `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) | Secret key (or legacy service_role). Server-only: lets Setup create your login and lets you add people without email. |
| `POSTGRES_URL_NON_POOLING` *(optional)* | Database → Connect → connection string. Lets Setup install the tables with one click; without it, Setup gives you a script to paste. |

## Optional extras

| Want | Do this |
|---|---|
| Premium voice | Add `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` (see **K.I.N.**), redeploy. |
| Lock a public demo | Add `DEMO_ACCESS_CODE`; visitors must enter it first. |
| Your own domain | Vercel → Settings → Domains. |

## If something's off

| Symptom | Fix |
|---|---|
| Yellow "Demo mode" bar at the top | No database connected yet. See "If the Supabase step didn't appear" above. |
| "Offline mode" chip on K.I.N.'s replies | `ANTHROPIC_API_KEY` missing or no credit. Add it in Vercel → Settings → Environment Variables, add credit in the Anthropic Console, then **Redeploy**. |
| Setup says "server key missing" | Your Supabase connection didn't include the secret key. Add `SUPABASE_SECRET_KEY` (table above) and redeploy. |
| Site stopped loading after a quiet week | The free Supabase project paused. Supabase dashboard → your project → **Restore**. |
| Changed a setting in Vercel and nothing happened | Vercel only picks up changes on a new deploy: Deployments → ⋯ → **Redeploy**. |
| Someone you added can't sign in | Settings → People → **Reset password**, give them the new one. |

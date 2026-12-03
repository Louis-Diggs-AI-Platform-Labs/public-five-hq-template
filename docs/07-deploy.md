# Deploy & cloud mode (manual path)

> The detailed, manual way to put it online. Most people should use **Go live** (Deploy button + one-click setup) instead.

This uses the same stack you already know: **GitHub** for the code, **Supabase** for the database and logins, **Vercel** for hosting.

## 1. Push the code to GitHub (private)

```bash
git init
git add .
git commit -m "F.I.V.E. HQ"
gh repo create five-hq --private --source . --push
```

`.gitignore` already keeps out `vault/` and `.env.local`. Double-check with `git status` that neither shows up.

## 2. Create the Supabase project

1. supabase.com → **New project**. Save the database password somewhere safe.
2. Tables: after deploying, open your site's **/setup** page. It installs them with one click if `POSTGRES_URL_NON_POOLING` is set, or gives you a script to paste into **SQL Editor** → **Run**.
3. **Authentication → URL Configuration**:
   - Site URL: your Vercel URL (e.g. `https://five-hq-yourname.vercel.app`) — you can update this after step 3.
   - Redirect URLs: add `https://<your-vercel-url>/auth/callback` and `http://localhost:3000/auth/callback`.
4. **Project Settings → API Keys**: copy the **Project URL**, the **publishable** (or legacy anon) key, and the **secret** (or legacy service_role) key. The secret key is server-only: it goes in Vercel's environment variables (never in a `NEXT_PUBLIC_` variable or in code).

## 3. Deploy on Vercel

1. vercel.com → **Add New → Project** → import the GitHub repo.
2. **Environment Variables** — add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key (or use `NEXT_PUBLIC_SUPABASE_ANON_KEY` with the legacy anon key) |
| `SUPABASE_SECRET_KEY` | secret key (or `SUPABASE_SERVICE_ROLE_KEY`). Server-only. Lets Setup create your login and Settings → People add people without email. |
| `ANTHROPIC_API_KEY` | your Claude key |
| `NEXT_PUBLIC_OWNER_NAME` | your first name |
| `FIVE_TIMEZONE` | e.g. `America/New_York` |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | optional premium voice |

   Easiest of all: skip the manual Supabase steps and use Vercel → **Storage → Create Database → Supabase**, which creates the project and adds all of these for you. See **Go live**.
3. **Deploy.** Open the URL → you'll see **Sign in** → enter your email → click the link in the email.

Your workspace is created automatically with starter categories.

## 4. Connect your computer (sync)

1. Supabase → **Table Editor → workspaces** → copy your workspace's `id`.
2. Create a file called **`.env.sync`** in the project root (it's git-ignored):
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SECRET_KEY=...   # or SUPABASE_SERVICE_ROLE_KEY
   FIVE_WORKSPACE_ID=...
   ```
3. `npm run sync` — pushes your `vault/` up and pulls anything from the website down.

Keeping these in `.env.sync` (not `.env.local`) means `npm run dev` on your computer stays in **local mode** on your files, while the website runs in cloud mode, and sync joins the two. If you'd rather your local dev server use the cloud too, put the two `NEXT_PUBLIC_SUPABASE_*` lines in `.env.local`.

## Updating

Push to GitHub → Vercel redeploys automatically. If a future version adds a new migration file, run it in the SQL Editor.

## Protecting a public demo

Deploying the template as a public demo with your API key? Set `DEMO_ACCESS_CODE` in Vercel. Visitors must enter the code before they can use the site (and spend your API credits). Without Supabase, a Vercel demo uses a scratch copy of the demo data that resets on each deploy.

## Updating an existing install

When a new version adds database changes (for example `0002_easy_mode.sql`: closed sign-ups, in-app settings and the usage log), sign in as the owner and open **/setup** → **Update database**. If automatic install isn't available, Setup shows a **Copy setup script** button: paste it into Supabase → SQL Editor → Run. Every script is safe to run more than once.

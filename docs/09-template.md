# Template & sharing the code

> How to publish a clean demo version anyone can use, with none of your information in it.

## Why it's safe by design

The app's code never contains personal or business information:

| Your stuff | Where it lives | In the template? |
|---|---|---|
| Tasks, notes, context, chats | `vault/` or Supabase | **No** — git-ignored / not in the code |
| Your name, keys, assistant name | `.env.local` / Vercel env vars | **No** — git-ignored |
| Demo data | `vault.example/` (fictional family + web studio) | Yes |
| Code, docs, slash commands | the repo | Yes |

## Make the template

1. (Recommended) Create `.template-blocklist` in the project root: one word per line that must **never** appear in public, like your name, your company and product names, family names, your email. This file is git-ignored.
   ```
   # .template-blocklist
   Jane
   Acme Corp
   jane@example.com
   ```
2. Run:
   ```bash
   npm run make-template
   ```
   It copies the project to `../five-hq-template` **without** `vault/`, `.env*`, `.git`, `node_modules` and build files, then scans every file for blocklisted words and anything that looks like an API key. If it finds something, it deletes the copy and tells you which file to fix.
3. Publish:
   ```bash
   cd ../five-hq-template
   git init && git add . && git commit -m "F.I.V.E. HQ template"
   gh repo create <your-github-org>/five-hq-template --public --source . --push
   ```

## What someone sees when they use it

- `npm install && npm run dev` → works immediately with the demo household and demo business.
- No API key → **offline mode** (keyword filing, no answers). Add their own key in `.env.local` for the full assistant.
- Docs, ⓘ buttons and slash commands all included.

## Hosting a live demo

Deploy the template to Vercel with your `ANTHROPIC_API_KEY` **and** a `DEMO_ACCESS_CODE`, then share the URL and code. The demo data resets on each deploy.

## Keeping it updated

Make improvements in your own project, then run `npm run make-template` again and push. The command rebuilds the template folder from scratch each time; commit from inside it.

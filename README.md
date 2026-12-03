# F.I.V.E. HQ — with K.I.N., your assistant

**F.I.V.E.** = Family · Innovation · Ventures · Enterprise  ·  **K.I.N.** = Knowledge · Insight · Next-steps

> One place for home and business, with an assistant you just talk to while it keeps everything organized.

Talk to K.I.N. by **voice or text** about anything — a bill, a kid's practice, a business idea, a question — and it **answers and files everything into the right place** on its own. Separate **Personal** and **Business** sides, a **Command Center** home screen, sharing with family or partners, and built-in docs with an ⓘ on everything.

## Deploy (about 5 minutes, no code)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FLouis-Diggs-AI-Platform-Labs%2Fpublic-five-hq-template&project-name=five-hq&repository-name=five-hq&env=ANTHROPIC_API_KEY%2CSETUP_CODE&envDescription=ANTHROPIC_API_KEY%3A%20your%20Claude%20key%20from%20console.anthropic.com%20(pay%20per%20use).%20SETUP_CODE%3A%20make%20up%20any%20private%20code%3B%20you%20will%20type%20it%20once%20when%20creating%20your%20login%20so%20nobody%20else%20can%20claim%20your%20site.&envLink=https%3A%2F%2Fgithub.com%2FLouis-Diggs-AI-Platform-Labs%2Fpublic-five-hq-template%2Fblob%2Fmain%2Fdocs%2F14-costs.md&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22supabase%22%2C%22productSlug%22%3A%22supabase%22%2C%22protocol%22%3A%22storage%22%7D%5D)

1. **Click Deploy.** Vercel copies this project to your GitHub, creates a free Supabase database, and asks for your Claude API key.
2. **Open your new site.** Setup installs the database (one click) and creates your login (name, email, password — no email is sent).
3. **Talk to K.I.N.** Add it to your phone's home screen. Add family or partners in Settings → People.

Step-by-step instructions: [Go live](docs/13-go-live.md).

## What it costs (honestly)

| | Cost |
|---|---|
| Vercel hosting (Hobby) | **Free** — personal, non-commercial use only |
| Supabase database | **Free** — 2 projects; a free project pauses after a week with no use (one-click restore) |
| **Claude API (K.I.N.'s brain)** | **Pay per use — not free.** Default model Haiku 5.5: $0.10 / $0.50 per million tokens in/out ≈ **$0.0006 per typical message** (≈ $0.50 for 900 messages). Sonnet ≈ 20×, Opus ≈ 40×. Web search (off by default): $10 per 1,000 searches. |
| Browser voice | **Free** |
| ElevenLabs premium voice | Optional — free plan with monthly credits; paid plans from a few dollars a month |

Every K.I.N. reply shows its estimated cost, and **Settings** shows this month's total. Prices checked 3 Dec 2026 — full details, worked examples and sources: [What it costs](docs/14-costs.md).

## Where your data goes

You deploy **your own** copy with **your own** accounts — nobody else (including whoever shared this template) can see your data. Your data lives in your Supabase project; messages to K.I.N. go to the Claude API to be answered; Chrome sends mic audio to Google for speech-to-text when you tap the mic. Sign-ups are closed: only you and the people you add can get in. No analytics or tracking. Full list: [Where your data goes](docs/15-privacy.md).

## Features

- **Command Center** home screen: K.I.N. in the middle (a living star that reacts as it listens, thinks and speaks), with the clock, an on-track gauge, coming up, alerts, active tasks, quick actions and all your areas around it.
- **K.I.N.**: voice or text in, voice and text out. Answers questions and auto-files tasks (with due dates), notes, ideas and new categories.
- **Personal / Business modes**, each with categories that hold context (memory), tasks, notes and conversation history.
- **Attachments**: tap 📎, paste a screenshot or drop a file (photos, PDFs, text). K.I.N. pulls out amounts, dates and names, files them, and keeps the original in that category's Files.
- **Trackers**: Money snapshot (bill totals, price-jump alerts), countdowns, credit dispute tracker (30-day alerts), checklists with progress, idea scorecard. All free, no AI needed for the math.
- **Morning briefing**, **weekly review**, **undo**, **search everything**, a read-only **family board** for a kitchen tablet, and **install as an app**.
- **Demo mode**: show it to anyone with sample data only, by handing over your phone or sending a link.
- **Copy / share / email me** on every reply, plus an optional free **daily brief email** (Resend).
- **Background R&B lofi** generated in the browser (original, royalty-free), quieting itself while you talk.
- **Security**: closed sign-ups, setup code, database-enforced permissions, private files, daily message limit, security headers. See [Security](docs/16-security.md).
- **People**: add someone with a password, choose Personal/Business and edit/view-only. Enforced by the database.
- **Cost transparency**: per-reply estimate, monthly usage, model picker with prices.
- **Built-in docs** at `/docs` and an ⓘ on every screen. **Backup** download in Settings.
- **Claude Code** slash commands (`/brief`, `/capture`, `/weekly-review`, `/cursor-prompt` …) for working from Cursor.

## Run it on your computer instead

```bash
npm install
cp .env.example .env.local     # add ANTHROPIC_API_KEY (optional)
npm run vault:init             # demo data (or: npm run vault:init -- --blank)
npm run dev                    # http://localhost:3000
```

No key? It still runs in offline mode (keyword filing, no answers).

## Docs

Everything is explained in the app under **Docs**, or in [`docs/`](docs): overview · setup · dashboard · K.I.N. · Claude Code · data · deploy · sharing · template · code map · customize · troubleshooting · go live · costs · privacy · security · email & alerts · trackers · demo.

Built with Next.js · Claude · Supabase · Vercel.

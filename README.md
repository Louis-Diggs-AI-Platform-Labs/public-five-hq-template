# F.I.V.E. HQ — with K.I.N., your assistant

**F.I.V.E.** = Family · Innovation · Ventures · Enterprise  ·  **K.I.N.** = Knowledge · Insight · Next-steps

> One place for home and business, with an assistant you just talk to while it keeps everything organized.

A personal + business home base. Talk to K.I.N. by **voice or text** about anything (a bill, a kid's practice, a business idea, a question) and it **answers and files everything into the right place** on its own. Switch between **Personal** and **Business** dashboards. Works with **Claude Code** in Cursor through slash commands, and can be **shared** with family or partners.

Built with Next.js · Claude (Anthropic API) · Supabase (optional) · Vercel.

## Features

- **Command Center** home screen: K.I.N. in the middle (a living star that reacts as it listens, thinks and speaks), with the clock, an on-track gauge, coming up, alerts, active tasks, quick actions and all your areas around it.
- **Sunny daytime design**: sky-to-sunset gradients, glass panels, bold condensed headings.

- **K.I.N.**: voice or text in, voice and text out. Answers questions (with web search) and auto-files tasks, notes, ideas and new categories, so you just talk.
- **Personal / Business modes**: separate dashboards, each split into categories (Home & Bills, Credit Repair, Kids Schedule, Trips… / Company, Ideas, Finance, Marketing…).
- **Categories** with context (memory), tasks with due dates, a dated notes log, and conversation history.
- **Built-in docs** at `/docs` explaining every piece, plus **ⓘ buttons** with one-line meanings everywhere.
- **Claude Code integration**: `/brief`, `/capture`, `/talk`, `/weekly-review`, `/cursor-prompt` and more, working on the same data.
- **Local or cloud**: plain markdown files on your computer with no accounts needed, or Supabase for logins, any-device access and **sharing** (per mode, edit or view-only).
- **Template-ready**: `npm run make-template` creates a clean copy with no personal data, after a privacy scan.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FLouis-Diggs-AI-Platform-Labs%2Fpublic-five-hq-template&project-name=five-hq&repository-name=five-hq&env=ANTHROPIC_API_KEY%2CNEXT_PUBLIC_OWNER_NAME&envDescription=Your%20Claude%20API%20key%20(console.anthropic.com)%20and%20the%20name%20K.I.N.%20should%20call%20you.&envLink=https%3A%2F%2Fgithub.com%2FLouis-Diggs-AI-Platform-Labs%2Fpublic-five-hq-template%2Fblob%2Fmain%2Fdocs%2F13-go-live.md)

One click copies this project to your GitHub and deploys it. It starts in demo mode; follow [Go live](docs/13-go-live.md) to add your own database and logins.

Step-by-step: [Go live](docs/13-go-live.md) (GitHub → Supabase → Vercel, about 15 minutes).

## Run it on your computer

```bash
npm install
cp .env.example .env.local     # add ANTHROPIC_API_KEY + your name
npm run vault:init             # demo data (or: npm run vault:init -- --blank)
npm run dev                    # http://localhost:3000
```

No API key? It still runs in offline mode (keyword filing, no answers), which is fine for a quick look.

Then in Cursor's terminal: `claude` → `/brief`.

## Docs

Everything is explained in the app under **Docs**, or in [`docs/`](docs):
overview · setup · dashboard · K.I.N. · Claude Code · data · deploy · sharing · template · code map · customize · troubleshooting.

## Privacy

Your data lives in `vault/` (git-ignored) or your own Supabase project. Keys live in `.env.local` / `.env.sync` (git-ignored). The code contains no personal information.

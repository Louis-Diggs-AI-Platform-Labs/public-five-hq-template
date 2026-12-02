# Claude Code — your second brain in Cursor

> How to use Claude Code inside this project, and what every slash command does.

## What it is

Claude Code is Anthropic's AI agent that works directly with the files in a folder. Opened inside this project, it reads `CLAUDE.md` first: that file tells it how your F.I.V.E. HQ is organized, the exact file formats, and the rules (privacy, no invented facts, flag when a professional is needed). From then on it can read and update your `vault/` the same way K.I.N. does, just with more depth.

**Use K.I.N.** for quick capture and questions, by voice, from anywhere.
**Use Claude Code** for longer sessions: planning, reviews, research, and writing prompts for your product repos.

## Getting started

1. Open the project folder in Cursor.
2. Open the terminal (`` Ctrl+` ``) and type `claude`.
3. Type `/` to see the commands below.

## Slash commands

| Command | What it does | Example |
|---|---|---|
| `/brief` | Today's briefing: overdue, today, this week, inbox, top 3 | `/brief business` |
| `/personal` | Personal mode + status snapshot | `/personal credit-repair` |
| `/business` | Business mode + status snapshot | `/business` |
| `/talk` | Deep conversation about one category; files decisions as you go | `/talk personal/home-buying` |
| `/capture` | File anything into the right place (can split into several items) | `/capture pay daycare friday, idea: client referral bonus` |
| `/weekly-review` | Clear inbox, list wins, handle stale tasks, set next week's top 5 | `/weekly-review` |
| `/new-category` | Create a category folder | `/new-category business/newsletter` |
| `/cursor-prompt` | Turn a business goal into a paste-ready Cursor prompt with acceptance criteria | `/cursor-prompt add Stripe checkout to the client portal` |
| `/sync` | Merge `vault/` with the cloud database (cloud mode) | `/sync` |

The command files live in `.claude/commands/`. Each is a plain markdown prompt: open one to see exactly what it tells Claude to do, and edit it to change the behavior. Add a new command by adding a new `.md` file.

## Permissions

`.claude/settings.json` lets Claude Code read and write `vault/` and run the sync and category scripts without asking every time. It **blocks** reading `.env` files (your keys) and `git add vault`.

## A simple routine

- **Morning (2 min):** `/brief` in Claude Code, or open the dashboard.
- **During the day:** talk to K.I.N. whenever something comes up.
- **Building a product:** `/cursor-prompt <goal>` → paste into Cursor in that product's repo.
- **Sunday (15 min):** `/weekly-review`.
